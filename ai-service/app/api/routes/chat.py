"""
Chat API Routes - Endpoints for AI chat conversations with Jarvis and Friday agents.
"""

from datetime import datetime
from typing import Optional, Union
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
import logging
import uuid

from app.schemas.chat_schemas import (
    StartConversationRequest,
    StartConversationResponse,
    SendMessageRequest,
    SendMessageResponse,
    ConversationHistoryResponse,
    ConversationListResponse,
    FeedbackRequest,
    FeedbackResponse,
    UserPreferencesResponse,
    UserPreferencesUpdate,
    MessageResponse,
    ConversationResponse,
    JobSuggestion,
    CandidateSuggestion,
)
from app.services.conversation_service import conversation_service
from app.agents import JarvisAgent, FridayAgent, AgentResponse

logger = logging.getLogger(__name__)

router = APIRouter()


def safe_parse_datetime(value: Union[str, datetime, None]) -> Optional[datetime]:
    """Safely parse a datetime value that might be a string, datetime, or None"""
    if value is None:
        return None
    if isinstance(value, datetime):
        return value
    if isinstance(value, str):
        try:
            return datetime.fromisoformat(value.replace('Z', '+00:00'))
        except (ValueError, AttributeError):
            return datetime.utcnow()
    return datetime.utcnow()


@router.post("/start", response_model=StartConversationResponse)
async def start_conversation(
    request: StartConversationRequest,
    user_id: str = Query(..., description="User ID")
):
    """
    Start a new conversation with an AI agent.

    - **agent_type**: JARVIS (job seeker assistant) or FRIDAY (recruiter assistant)
    - **initial_message**: Optional first message to send
    - **title**: Optional conversation title
    """
    try:
        # Create conversation (validates user exists)
        try:
            conversation = await conversation_service.create_conversation(
                user_id=user_id,
                agent_type=request.agent_type.value,
                title=request.title,
                initial_context=request.context
            )
        except ValueError as e:
            raise HTTPException(status_code=404, detail=str(e))

        initial_response = None
        suggestions = None

        # Process initial message if provided
        if request.initial_message:
            # Get agent
            agent = await _get_agent(request.agent_type.value, user_id)

            # Process message
            agent_response = await agent.process_message(request.initial_message)

            # Save messages
            await conversation_service.add_message(
                conversation_id=conversation["id"],
                role="USER",
                content=request.initial_message
            )
            await conversation_service.add_message(
                conversation_id=conversation["id"],
                role="ASSISTANT",
                content=agent_response.message,
                metadata=agent_response.metadata
            )

            initial_response = agent_response.message
            suggestions = agent_response.suggestions
        else:
            # Get default greeting and suggestions
            agent = await _get_agent(request.agent_type.value, user_id)
            if request.agent_type.value == "JARVIS":
                initial_response = "Hi! I'm Jarvis, your AI career assistant. I can help you find jobs, prepare for interviews, improve your CV, and give career advice. What would you like to work on today?"
                suggestions = ["Help me find a job", "Interview preparation", "Review my CV", "Career advice"]
            else:
                initial_response = "Hi! I'm Friday, your AI recruiting assistant. I can help you find candidates, draft outreach messages, screen applicants, and plan interviews. What would you like to work on?"
                suggestions = ["Find candidates", "Draft outreach", "Screen applicants", "Interview planning"]

            # Save greeting
            await conversation_service.add_message(
                conversation_id=conversation["id"],
                role="ASSISTANT",
                content=initial_response
            )

        return StartConversationResponse(
            conversation_id=conversation["id"],
            agent_type=conversation["agentType"],
            title=conversation["title"] or f"Chat with {request.agent_type.value}",
            status=conversation["status"],
            initial_response=initial_response,
            suggestions=suggestions,
            created_at=safe_parse_datetime(conversation.get("createdAt")) or datetime.utcnow()
        )

    except Exception as e:
        logger.error(f"Error starting conversation: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/message", response_model=SendMessageResponse)
async def send_message(
    request: SendMessageRequest,
    user_id: str = Query(..., description="User ID")
):
    """
    Send a message in a conversation and get an AI response.
    """
    try:
        # Verify conversation exists and belongs to user
        conversation = await conversation_service.get_conversation(
            request.conversation_id,
            user_id=user_id
        )
        if not conversation:
            raise HTTPException(status_code=404, detail="Conversation not found")

        if conversation["status"] != "ACTIVE":
            raise HTTPException(status_code=400, detail="Conversation is not active")

        # Get agent
        agent = await _get_agent(conversation["agentType"], user_id)

        # Load conversation context into agent
        if conversation.get("context"):
            agent.set_context(conversation["context"])

        # Process message
        agent_response = await agent.process_message(request.message)

        # Save user message
        user_msg = await conversation_service.add_message(
            conversation_id=request.conversation_id,
            role="USER",
            content=request.message
        )

        # Save assistant response
        assistant_msg = await conversation_service.add_message(
            conversation_id=request.conversation_id,
            role="ASSISTANT",
            content=agent_response.message,
            metadata=agent_response.metadata
        )

        # Update conversation context
        await conversation_service.update_conversation(
            request.conversation_id,
            {"context": agent.get_context()}
        )

        # Format response
        jobs = [
            JobSuggestion(**job) for job in agent_response.jobs
        ] if agent_response.jobs else None

        candidates = [
            CandidateSuggestion(**c) for c in agent_response.candidates
        ] if agent_response.candidates else None

        return SendMessageResponse(
            message_id=assistant_msg["id"],
            conversation_id=request.conversation_id,
            response=agent_response.message,
            suggestions=agent_response.suggestions,
            jobs=jobs,
            candidates=candidates,
            metadata=agent_response.metadata,
            created_at=safe_parse_datetime(assistant_msg.get("createdAt")) or datetime.utcnow()
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error sending message: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/message/stream")
async def stream_message(
    request: SendMessageRequest,
    user_id: str = Query(..., description="User ID")
):
    """
    Stream a message response using Server-Sent Events (SSE).
    Tokens are sent as they are generated by the LLM.

    SSE event format:
    - data: {"type": "metadata", "intent": "...", "suggestions": [...]}
    - data: {"type": "token", "content": "..."}
    - data: {"type": "done", "message_id": "...", "conversation_id": "..."}
    - data: [DONE]
    """
    import json as _json

    # Verify conversation exists and belongs to user
    conversation = await conversation_service.get_conversation(
        request.conversation_id,
        user_id=user_id
    )
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")

    if conversation["status"] != "ACTIVE":
        raise HTTPException(status_code=400, detail="Conversation is not active")

    # Get agent
    agent = await _get_agent(conversation["agentType"], user_id)

    # Load conversation context
    if conversation.get("context"):
        agent.set_context(conversation["context"])

    async def event_generator():
        full_response = ""
        metadata = {}

        try:
            # Save user message first
            await conversation_service.add_message(
                conversation_id=request.conversation_id,
                role="USER",
                content=request.message
            )

            # Stream agent response
            async for event in agent.stream_response(request.message):
                if event["type"] == "metadata":
                    metadata = event
                    yield f"data: {_json.dumps(event)}\n\n"

                elif event["type"] == "token":
                    yield f"data: {_json.dumps(event)}\n\n"

                elif event["type"] == "done":
                    full_response = event.get("full_response", "")

            # Save assistant response to DB
            assistant_msg = await conversation_service.add_message(
                conversation_id=request.conversation_id,
                role="ASSISTANT",
                content=full_response,
                metadata={
                    "intent": metadata.get("intent"),
                    "confidence": metadata.get("confidence"),
                    "streamed": True,
                }
            )

            # Update conversation context
            await conversation_service.update_conversation(
                request.conversation_id,
                {"context": agent.get_context()}
            )

            # Send final done event with message ID
            done_event = {
                "type": "done",
                "message_id": assistant_msg["id"],
                "conversation_id": request.conversation_id,
                "suggestions": metadata.get("suggestions", []),
            }
            yield f"data: {_json.dumps(done_event)}\n\n"
            yield "data: [DONE]\n\n"

        except Exception as e:
            logger.error(f"Error in stream: {e}")
            error_event = {"type": "error", "message": str(e)}
            yield f"data: {_json.dumps(error_event)}\n\n"
            yield "data: [DONE]\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.get("/history/{conversation_id}", response_model=ConversationHistoryResponse)
async def get_conversation_history(
    conversation_id: str,
    user_id: str = Query(..., description="User ID"),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0)
):
    """
    Get the message history for a conversation.
    """
    try:
        # Verify conversation exists and belongs to user
        conversation = await conversation_service.get_conversation(
            conversation_id,
            user_id=user_id
        )
        if not conversation:
            raise HTTPException(status_code=404, detail="Conversation not found")

        # Get messages
        messages = await conversation_service.get_messages(
            conversation_id,
            limit=limit,
            offset=offset
        )

        return ConversationHistoryResponse(
            conversation_id=conversation_id,
            agent_type=conversation["agentType"],
            title=conversation.get("title"),
            status=conversation["status"],
            messages=[
                MessageResponse(
                    id=m["id"],
                    conversation_id=m["conversationId"],
                    role=m["role"],
                    content=m["content"],
                    metadata=m.get("metadata"),
                    rating=m.get("rating"),
                    feedback=m.get("feedback"),
                    created_at=safe_parse_datetime(m.get("createdAt")) or datetime.utcnow()
                ) for m in messages
            ],
            total_count=conversation.get("messageCount", len(messages))
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting conversation history: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/conversations", response_model=ConversationListResponse)
async def list_conversations(
    user_id: str = Query(..., description="User ID"),
    agent_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    limit: int = Query(default=20, ge=1, le=50),
    offset: int = Query(default=0, ge=0)
):
    """
    List conversations for a user.
    """
    try:
        conversations = await conversation_service.list_conversations(
            user_id=user_id,
            agent_type=agent_type,
            status=status,
            limit=limit,
            offset=offset
        )

        return ConversationListResponse(
            conversations=[
                ConversationResponse(
                    id=c["id"],
                    user_id=c["userId"],
                    agent_type=c["agentType"],
                    title=c.get("title"),
                    status=c["status"],
                    message_count=c.get("messageCount", 0),
                    last_message_at=safe_parse_datetime(c.get("lastMessageAt")),
                    created_at=safe_parse_datetime(c.get("createdAt")) or datetime.utcnow(),
                    updated_at=safe_parse_datetime(c.get("updatedAt"))
                ) for c in conversations
            ],
            total_count=len(conversations),
            limit=limit,
            offset=offset
        )

    except Exception as e:
        logger.error(f"Error listing conversations: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/feedback", response_model=FeedbackResponse)
async def submit_feedback(
    request: FeedbackRequest,
    user_id: str = Query(..., description="User ID")
):
    """
    Submit feedback for a message.
    """
    try:
        success = await conversation_service.rate_message(
            message_id=request.message_id,
            rating=request.rating,
            feedback=request.feedback
        )

        if not success:
            raise HTTPException(status_code=404, detail="Message not found")

        return FeedbackResponse(
            success=True,
            message_id=request.message_id
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error submitting feedback: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{conversation_id}")
async def delete_conversation(
    conversation_id: str,
    user_id: str = Query(..., description="User ID"),
    permanent: bool = Query(default=False, description="Permanently delete (True) or just archive (False)")
):
    """
    Delete or archive a conversation.

    - **permanent=False** (default): Archive the conversation (set status to COMPLETED)
    - **permanent=True**: Permanently delete the conversation and all its messages
    """
    try:
        if permanent:
            success = await conversation_service.delete_conversation(
                conversation_id=conversation_id,
                user_id=user_id
            )
            message = "Conversation permanently deleted"
        else:
            success = await conversation_service.end_conversation(
                conversation_id=conversation_id,
                user_id=user_id
            )
            message = "Conversation archived"

        if not success:
            raise HTTPException(status_code=404, detail="Conversation not found")

        return {"success": True, "message": message}

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting conversation: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/all/conversations")
async def delete_all_conversations(
    user_id: str = Query(..., description="User ID"),
    agent_type: Optional[str] = Query(default=None, description="Filter by agent type (JARVIS or FRIDAY)"),
    confirm: bool = Query(..., description="Must be True to confirm deletion")
):
    """
    Delete ALL conversations and messages for a user.

    **WARNING**: This action is irreversible!

    - **confirm**: Must be set to True to confirm the deletion
    - **agent_type**: Optional filter to only delete conversations with a specific agent
    """
    try:
        if not confirm:
            raise HTTPException(
                status_code=400,
                detail="You must set confirm=true to delete all conversations"
            )

        result = await conversation_service.delete_all_conversations(
            user_id=user_id,
            agent_type=agent_type
        )

        return {
            "success": True,
            "message": f"Deleted {result['conversations_deleted']} conversations and {result['messages_deleted']} messages",
            **result
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting all conversations: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{conversation_id}/messages")
async def clear_conversation_messages(
    conversation_id: str,
    user_id: str = Query(..., description="User ID")
):
    """
    Clear all messages in a conversation but keep the conversation itself.
    Useful for "start fresh" functionality.
    """
    try:
        result = await conversation_service.clear_conversation_messages(
            conversation_id=conversation_id,
            user_id=user_id
        )

        if result is None:
            raise HTTPException(status_code=404, detail="Conversation not found")

        return {
            "success": True,
            "message": f"Cleared {result['messages_deleted']} messages from conversation",
            **result
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error clearing conversation messages: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/preferences", response_model=UserPreferencesResponse)
async def get_preferences(
    user_id: str = Query(..., description="User ID")
):
    """
    Get user's career preferences.
    """
    try:
        preferences = await conversation_service.get_or_create_preferences(user_id)

        return UserPreferencesResponse(
            id=preferences["id"],
            user_id=preferences["userId"],
            preferred_roles=preferences.get("preferredRoles"),
            preferred_locations=preferences.get("preferredLocations"),
            remote_preference=preferences.get("remotePreference", "ANY"),
            industries=preferences.get("industries"),
            company_size=preferences.get("companySize"),
            salary_min=preferences.get("salaryMin"),
            salary_max=preferences.get("salaryMax"),
            salary_currency=preferences.get("salaryCurrency", "USD"),
            job_search_status=preferences.get("jobSearchStatus", "ACTIVE"),
            experience_level=preferences.get("experienceLevel"),
            employment_type=preferences.get("employmentType"),
            must_have_skills=preferences.get("mustHaveSkills"),
            nice_to_have_skills=preferences.get("niceToHaveSkills"),
            deal_breakers=preferences.get("dealBreakers"),
            created_at=safe_parse_datetime(preferences.get("createdAt")) or datetime.utcnow(),
            updated_at=safe_parse_datetime(preferences.get("updatedAt"))
        )

    except Exception as e:
        logger.error(f"Error getting preferences: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.patch("/preferences", response_model=UserPreferencesResponse)
async def update_preferences(
    request: UserPreferencesUpdate,
    user_id: str = Query(..., description="User ID")
):
    """
    Update user's career preferences.
    """
    try:
        updates = request.model_dump(exclude_unset=True)
        preferences = await conversation_service.update_preferences(user_id, updates)

        return UserPreferencesResponse(
            id=preferences["id"],
            user_id=preferences["userId"],
            preferred_roles=preferences.get("preferredRoles"),
            preferred_locations=preferences.get("preferredLocations"),
            remote_preference=preferences.get("remotePreference", "ANY"),
            industries=preferences.get("industries"),
            company_size=preferences.get("companySize"),
            salary_min=preferences.get("salaryMin"),
            salary_max=preferences.get("salaryMax"),
            salary_currency=preferences.get("salaryCurrency", "USD"),
            job_search_status=preferences.get("jobSearchStatus", "ACTIVE"),
            experience_level=preferences.get("experienceLevel"),
            employment_type=preferences.get("employmentType"),
            must_have_skills=preferences.get("mustHaveSkills"),
            nice_to_have_skills=preferences.get("niceToHaveSkills"),
            deal_breakers=preferences.get("dealBreakers"),
            created_at=safe_parse_datetime(preferences.get("createdAt")) or datetime.utcnow(),
            updated_at=safe_parse_datetime(preferences.get("updatedAt"))
        )

    except Exception as e:
        logger.error(f"Error updating preferences: {e}")
        raise HTTPException(status_code=500, detail=str(e))


async def _get_agent(agent_type: str, user_id: str):
    """
    Get the appropriate agent based on type, pre-initialized with user CV data.
    Fetches the user's CV from the database so the agent can ground all responses
    in actual CV content (RAG pattern).
    """
    cv_data = await _fetch_user_cv(user_id)

    if agent_type == "JARVIS":
        agent = JarvisAgent(user_id=user_id, cv_data=cv_data)
        return agent
    elif agent_type == "FRIDAY":
        agent = FridayAgent(user_id=user_id)
        return agent
    else:
        raise ValueError(f"Unknown agent type: {agent_type}")


async def _fetch_user_cv(user_id: str) -> dict:
    """
    Fetch the user's CV from the database for agent initialization.
    Returns parsed CV data dict or empty dict if no CV found.
    This enables agents to ground all responses in actual CV content.
    """
    try:
        from app.db import get_db_session
        from app.db.models import CV, CVSkill, Experience, Education
        from sqlalchemy import select
        from sqlalchemy.orm import selectinload

        async with get_db_session() as session:
            # Try primary CV first
            query = (
                select(CV)
                .where(CV.userId == user_id, CV.isPrimary == True, CV.deletedAt == None)
                .options(
                    selectinload(CV.skills).selectinload(CVSkill.skill),
                    selectinload(CV.experiences),
                    selectinload(CV.educations),
                )
            )
            result = await session.execute(query)
            cv = result.scalar_one_or_none()

            # Fallback to most recent CV
            if not cv:
                fallback_query = (
                    select(CV)
                    .where(CV.userId == user_id, CV.deletedAt == None)
                    .order_by(CV.createdAt.desc())
                    .limit(1)
                    .options(
                        selectinload(CV.skills).selectinload(CVSkill.skill),
                        selectinload(CV.experiences),
                        selectinload(CV.educations),
                    )
                )
                fallback_result = await session.execute(fallback_query)
                cv = fallback_result.scalar_one_or_none()

            if not cv:
                logger.info(f"No CV found for user {user_id}")
                return {}

            # Validate CV has actual content
            has_content = bool(
                (cv.rawText and cv.rawText.strip())
                or cv.parsedData
                or (cv.summary and cv.summary.strip())
            )

            if not has_content:
                logger.warning(f"CV {cv.id} exists but has no content")
                return {"id": cv.id, "fileName": cv.fileName, "_no_content": True}

            # Extract skills
            skills_list = []
            for cv_skill in cv.skills:
                if cv_skill.skill:
                    skills_list.append({
                        "name": cv_skill.skill.name,
                        "level": cv_skill.level,
                        "years": cv_skill.yearsOfExperience
                    })

            # Extract experiences
            experiences_list = []
            for exp in cv.experiences:
                experiences_list.append({
                    "title": exp.jobTitle,
                    "company": exp.companyName,
                    "location": exp.location,
                    "startDate": exp.startDate.isoformat() if exp.startDate else None,
                    "endDate": exp.endDate.isoformat() if exp.endDate else None,
                    "isCurrent": exp.isCurrent,
                    "description": exp.description
                })

            # Extract education
            education_list = []
            for edu in cv.educations:
                education_list.append({
                    "institution": edu.institution,
                    "degree": edu.degree,
                    "field": edu.fieldOfStudy,
                    "endDate": edu.endDate.isoformat() if edu.endDate else None
                })

            # Parse parsedData JSON
            parsed_data = {}
            if cv.parsedData:
                try:
                    import json as _json
                    parsed_data = _json.loads(cv.parsedData) if isinstance(cv.parsedData, str) else cv.parsedData
                except (Exception,):
                    pass

            cv_data = {
                "id": cv.id,
                "title": cv.title,
                "fileName": cv.fileName,
                "summary": cv.summary,
                "rawText": cv.rawText[:3000] if cv.rawText else None,
                "skills": skills_list,
                "experiences": experiences_list,
                "education": education_list,
                "contact": {
                    "email": cv.parsedEmail,
                    "phone": cv.parsedPhone,
                    "location": cv.parsedLocation,
                    "linkedin": cv.parsedLinkedIn
                },
                "parsedData": parsed_data,
                "_has_content": True
            }

            logger.info(
                f"Pre-loaded CV {cv.id} for user {user_id}: "
                f"{len(skills_list)} skills, {len(experiences_list)} experiences"
            )
            return cv_data

    except Exception as e:
        logger.error(f"Error fetching CV for agent init: {e}")
        return {}
