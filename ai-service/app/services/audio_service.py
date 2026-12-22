"""
Audio Service - Whisper STT + OpenAI TTS wrapper.

Handles speech-to-text transcription via Whisper and text-to-speech
synthesis via OpenAI TTS API. Uses the existing openai package.
"""

import io
import re
import logging
from dataclasses import dataclass
from typing import AsyncGenerator, Optional

from openai import AsyncOpenAI
from app.core.config import settings

logger = logging.getLogger(__name__)


@dataclass
class TranscriptionResult:
    """Result of audio transcription."""
    text: str
    language: Optional[str] = None
    duration_seconds: Optional[float] = None


def split_sentences(text: str) -> list[str]:
    """Split text into sentences for incremental TTS synthesis."""
    # Split on sentence-ending punctuation followed by whitespace
    raw = re.split(r'(?<=[.!?])\s+', text.strip())
    # Merge very short fragments with previous sentence
    sentences = []
    for part in raw:
        part = part.strip()
        if not part:
            continue
        if sentences and len(sentences[-1]) < 20:
            sentences[-1] = sentences[-1] + " " + part
        else:
            sentences.append(part)
    return sentences


class AudioService:
    """Wraps OpenAI Whisper STT and TTS APIs."""

    def __init__(self):
        self._client: Optional[AsyncOpenAI] = None

    def _get_client(self) -> AsyncOpenAI:
        if self._client is None:
            kwargs = {}
            if settings.OPENAI_API_KEY:
                kwargs["api_key"] = settings.OPENAI_API_KEY
            if settings.OPENAI_API_BASE:
                kwargs["base_url"] = settings.OPENAI_API_BASE
            self._client = AsyncOpenAI(**kwargs)
        return self._client

    async def transcribe(
        self,
        audio_bytes: bytes,
        filename: str = "audio.webm",
        language: Optional[str] = None,
    ) -> TranscriptionResult:
        """
        Transcribe audio bytes using OpenAI Whisper.

        Args:
            audio_bytes: Raw audio data (WebM/Opus, WAV, MP3, etc.)
            filename: Original filename with extension for format detection
            language: Optional ISO-639-1 language code to improve accuracy

        Returns:
            TranscriptionResult with transcribed text
        """
        client = self._get_client()

        audio_file = io.BytesIO(audio_bytes)
        audio_file.name = filename

        kwargs = {
            "model": settings.OPENAI_STT_MODEL,
            "file": audio_file,
            "response_format": "verbose_json",
        }
        if language:
            kwargs["language"] = language

        try:
            result = await client.audio.transcriptions.create(**kwargs)

            return TranscriptionResult(
                text=result.text.strip(),
                language=getattr(result, "language", None),
                duration_seconds=getattr(result, "duration", None),
            )
        except Exception as e:
            logger.error(f"Transcription error: {e}")
            raise

    async def synthesize(self, text: str, voice: str = "onyx") -> bytes:
        """
        Synthesize text to speech using OpenAI TTS.

        Args:
            text: Text to synthesize
            voice: TTS voice name (alloy, echo, fable, onyx, nova, shimmer)

        Returns:
            MP3 audio bytes
        """
        client = self._get_client()

        try:
            response = await client.audio.speech.create(
                model=settings.OPENAI_TTS_MODEL,
                voice=voice,
                input=text,
                response_format="mp3",
            )
            return response.content
        except Exception as e:
            logger.error(f"TTS synthesis error: {e}")
            raise

    async def synthesize_streamed(
        self, text: str, voice: str = "onyx"
    ) -> AsyncGenerator[bytes, None]:
        """
        Stream TTS audio for faster time-to-first-byte.

        Args:
            text: Text to synthesize
            voice: TTS voice name

        Yields:
            Chunks of MP3 audio bytes
        """
        client = self._get_client()

        try:
            response = await client.audio.speech.create(
                model=settings.OPENAI_TTS_MODEL,
                voice=voice,
                input=text,
                response_format="mp3",
            )
            # OpenAI returns full content; yield in chunks for streaming playback
            content = response.content
            chunk_size = 4096
            for i in range(0, len(content), chunk_size):
                yield content[i : i + chunk_size]
        except Exception as e:
            logger.error(f"TTS streaming error: {e}")
            raise


# Singleton
audio_service = AudioService()
