"""
Chat API Routes - Endpoints for AI chat conversations with Jarvis and Friday agents.
"""

from datetime import datetime
from typing import Optional, Union
from fastapi import APIRouter, HTTPException, Query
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
            agent = _get_agent(request.agent_type.value, user_id)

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
            agent = _get_agent(request.agent_type.value, user_id)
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
        agent = _get_agent(conversation["agentType"], user_id)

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


def _get_agent(agent_type: str, user_id: str):
    """Get the appropriate agent based on type."""
    if agent_type == "JARVIS":
        return JarvisAgent(user_id=user_id)
    elif agent_type == "FRIDAY":
        return FridayAgent(user_id=user_id)
    else:
        raise ValueError(f"Unknown agent type: {agent_type}")
