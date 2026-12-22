"""
Audio Chat Routes - WebSocket endpoint for real-time voice conversations
and HTTP fallback endpoints for Basic Audio mode.
"""

import json
import logging
from typing import Optional

from fastapi import APIRouter, HTTPException, Query, UploadFile, File, WebSocket, WebSocketDisconnect
from fastapi.responses import Response

from app.core.config import settings
from app.services.audio_service import audio_service, split_sentences
from app.services.conversation_service import conversation_service
from app.schemas.chat_schemas import AudioTranscribeResponse, AudioSynthesizeRequest

logger = logging.getLogger(__name__)

router = APIRouter()


async def _get_agent(agent_type: str, user_id: str):
    """Reuse the same agent factory pattern from chat.py."""
    from app.api.routes.chat import _get_agent as chat_get_agent
    return await chat_get_agent(agent_type, user_id)


def _get_voice_for_agent(agent_type: str) -> str:
    """Get the configured TTS voice for an agent type."""
    if agent_type == "JARVIS":
        return settings.JARVIS_TTS_VOICE
    return settings.FRIDAY_TTS_VOICE


@router.websocket("/ws/{conversation_id}")
async def audio_conversation(
    websocket: WebSocket,
    conversation_id: str,
    user_id: str = "",
):
    """
    Bidirectional audio WebSocket for phone-call style interaction.

    Protocol:
        Client → Server:
            Binary frame: audio data (WebM/Opus or WAV)
            JSON: {"type": "config", "language": "en"}
            JSON: {"type": "start_interview", "job_type": "..."}
            JSON: {"type": "end_interview"}
            JSON: {"type": "end_session"}

        Server → Client:
            JSON: {"type": "transcription", "text": "..."}
            JSON: {"type": "token", "content": "..."}
            JSON: {"type": "metadata", ...}
            JSON: {"type": "interview_state", ...}
            Binary frame: MP3 audio chunk (TTS response)
            JSON: {"type": "turn_complete"}
            JSON: {"type": "done", "message_id": "..."}
            JSON: {"type": "error", "message": "..."}
    """
    if not settings.AUDIO_ENABLED:
        await websocket.close(code=4001, reason="Audio is disabled")
        return

    # Accept connection
    await websocket.accept()
    logger.info(f"Audio WebSocket connected: conversation={conversation_id}, user={user_id}")

    # Validate conversation
    conversation = await conversation_service.get_conversation(conversation_id, user_id=user_id)
    if not conversation:
        await websocket.send_json({"type": "error", "message": "Conversation not found"})
        await websocket.close(code=4004)
        return

    if conversation["status"] != "ACTIVE":
        await websocket.send_json({"type": "error", "message": "Conversation is not active"})
        await websocket.close(code=4004)
        return

    agent_type = conversation["agentType"]
    voice = _get_voice_for_agent(agent_type)

    # Initialize agent
    try:
        agent = await _get_agent(agent_type, user_id)
        if conversation.get("context"):
            agent.set_context(conversation["context"])
    except Exception as e:
        await websocket.send_json({"type": "error", "message": f"Agent init failed: {e}"})
        await websocket.close(code=4500)
        return

    # Session state
    language: Optional[str] = None
    interview_active = False

    try:
        while True:
            raw = await websocket.receive()

            # --- Binary frame: audio data ---
            if "bytes" in raw and raw["bytes"]:
                audio_data = raw["bytes"]

                # Transcribe with Whisper
                try:
                    result = await audio_service.transcribe(
                        audio_data, filename="audio.webm", language=language
                    )
                    text = result.text
                except Exception as e:
                    await websocket.send_json({"type": "error", "message": f"Transcription failed: {e}"})
                    continue

                if not text.strip():
                    await websocket.send_json({"type": "transcription", "text": ""})
                    continue

                # Send transcription back
                await websocket.send_json({
                    "type": "transcription",
                    "text": text,
                    "language": result.language,
                    "duration_seconds": result.duration_seconds,
                })

                # Save user message
                await conversation_service.add_message(
                    conversation_id=conversation_id,
                    role="USER",
                    content=text,
                    metadata={"input_mode": "audio", "audio_duration_seconds": result.duration_seconds},
                )

                # Process through agent (same pipeline as text chat)
                full_response = ""
                metadata = {}

                try:
                    if interview_active and hasattr(agent, "stream_interview_response"):
                        stream = agent.stream_interview_response(text)
                    else:
                        stream = agent.stream_response(text)

                    async for event in stream:
                        if event["type"] == "metadata":
                            metadata = event
                            await websocket.send_json(event)
                        elif event["type"] == "token":
                            full_response += event["content"]
                            await websocket.send_json(event)
                        elif event["type"] == "done":
                            full_response = event.get("full_response", full_response)
                except Exception as e:
                    logger.error(f"Agent stream error: {e}")
                    await websocket.send_json({"type": "error", "message": f"Agent error: {e}"})
                    continue

                # Save assistant message
                assistant_msg = await conversation_service.add_message(
                    conversation_id=conversation_id,
                    role="ASSISTANT",
                    content=full_response,
                    metadata={
                        "intent": metadata.get("intent"),
                        "input_mode": "audio",
                        "tts_voice": voice,
                    },
                )

                # Synthesize TTS sentence-by-sentence for faster playback
                sentences = split_sentences(full_response)
                for sentence in sentences:
                    try:
                        audio_chunk = await audio_service.synthesize(sentence, voice)
                        await websocket.send_bytes(audio_chunk)
                    except Exception as e:
                        logger.error(f"TTS error for sentence: {e}")

                # Update conversation context
                await conversation_service.update_conversation(
                    conversation_id, {"context": agent.get_context()}
                )

                # Signal turn complete
                await websocket.send_json({
                    "type": "turn_complete",
                    "message_id": assistant_msg["id"],
                })

            # --- Text frame: JSON commands ---
            elif "text" in raw and raw["text"]:
                try:
                    msg = json.loads(raw["text"])
                except json.JSONDecodeError:
                    continue

                msg_type = msg.get("type", "")

                if msg_type == "config":
                    language = msg.get("language")
                    await websocket.send_json({"type": "config_ack", "language": language})

                elif msg_type == "start_interview":
                    interview_active = True
                    job_type = msg.get("job_type", "general")
                    if hasattr(agent, "start_audio_interview"):
                        opening = await agent.start_audio_interview(job_type)
                        await websocket.send_json({
                            "type": "interview_state",
                            "stage": "opening",
                            "active": True,
                        })
                        await websocket.send_json({"type": "token", "content": opening})

                        # TTS for opening question
                        try:
                            audio_chunk = await audio_service.synthesize(opening, voice)
                            await websocket.send_bytes(audio_chunk)
                        except Exception as e:
                            logger.error(f"TTS error for interview opening: {e}")

                        await websocket.send_json({"type": "turn_complete"})

                elif msg_type == "end_interview":
                    interview_active = False
                    if hasattr(agent, "end_audio_interview"):
                        evaluation = await agent.end_audio_interview()
                        await websocket.send_json({
                            "type": "interview_state",
                            "stage": "completed",
                            "active": False,
                            "evaluation": evaluation,
                        })
                    else:
                        await websocket.send_json({
                            "type": "interview_state",
                            "stage": "completed",
                            "active": False,
                        })

                elif msg_type == "end_session":
                    await websocket.send_json({"type": "session_ended"})
                    break

    except WebSocketDisconnect:
        logger.info(f"Audio WebSocket disconnected: conversation={conversation_id}")
    except Exception as e:
        logger.error(f"Audio WebSocket error: {e}")
        try:
            await websocket.send_json({"type": "error", "message": str(e)})
        except Exception:
            pass
    finally:
        try:
            await websocket.close()
        except Exception:
            pass


# --- HTTP Fallback Endpoints (for Basic Audio mode) ---


@router.post("/transcribe", response_model=AudioTranscribeResponse)
async def transcribe_audio(
    file: UploadFile = File(...),
    user_id: str = Query(..., description="User ID"),
    language: Optional[str] = Query(default=None, description="Language code"),
):
    """
    Transcribe an audio file to text using Whisper.
    Used by Basic Audio mode as HTTP fallback.
    """
    if not settings.AUDIO_ENABLED:
        raise HTTPException(status_code=403, detail="Audio is disabled")

    audio_bytes = await file.read()

    if len(audio_bytes) == 0:
        raise HTTPException(status_code=400, detail="Empty audio file")

    # Check duration limit (rough estimate: ~16kB/s for WebM/Opus)
    estimated_duration = len(audio_bytes) / 16000
    if estimated_duration > settings.AUDIO_MAX_DURATION_SECONDS:
        raise HTTPException(
            status_code=400,
            detail=f"Audio exceeds {settings.AUDIO_MAX_DURATION_SECONDS}s limit",
        )

    try:
        result = await audio_service.transcribe(
            audio_bytes, filename=file.filename or "audio.webm", language=language
        )
        return AudioTranscribeResponse(
            text=result.text,
            language=result.language,
            duration_seconds=result.duration_seconds,
        )
    except Exception as e:
        logger.error(f"Transcription endpoint error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/synthesize")
async def synthesize_speech(
    request: AudioSynthesizeRequest,
    user_id: str = Query(..., description="User ID"),
):
    """
    Synthesize text to speech using OpenAI TTS.
    Returns MP3 audio bytes.
    """
    if not settings.AUDIO_ENABLED:
        raise HTTPException(status_code=403, detail="Audio is disabled")

    if not request.text.strip():
        raise HTTPException(status_code=400, detail="Empty text")

    voice = request.voice or settings.JARVIS_TTS_VOICE

    try:
        audio_bytes = await audio_service.synthesize(request.text, voice)
        return Response(
            content=audio_bytes,
            media_type="audio/mpeg",
            headers={"Content-Disposition": "inline; filename=response.mp3"},
        )
    except Exception as e:
        logger.error(f"Synthesis endpoint error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
