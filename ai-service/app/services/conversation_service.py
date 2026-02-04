"""
Conversation Service - Manages chat conversations and messages in the database.
"""

from datetime import datetime
from typing import Any, Dict, List, Optional
from sqlalchemy import select, update, and_, desc
from sqlalchemy.ext.asyncio import AsyncSession
import json
import logging
import uuid

from app.db import get_db_session
from app.db.models import Conversation, Message, UserPreferences


def generate_id() -> str:
    """Generate a CUID-like ID using UUID"""
    return str(uuid.uuid4())[:25]  # Truncate to match CUID length

logger = logging.getLogger(__name__)


class ConversationService:
    """
    Service for managing AI chat conversations.
    Handles CRUD operations for conversations, messages, and user preferences.
    """

    async def create_conversation(
        self,
        user_id: str,
        agent_type: str = "JARVIS",
        title: Optional[str] = None,
        initial_context: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """Create a new conversation"""
        from app.db.models import User

        async with get_db_session() as session:
            # Verify user exists to provide helpful error message
            user_query = select(User).where(User.id == user_id)
            user_result = await session.execute(user_query)
            user = user_result.scalar_one_or_none()

            if not user:
                raise ValueError(f"User with ID '{user_id}' not found. Please ensure you are logged in with a valid account.")

            conversation = Conversation(
                id=generate_id(),
                userId=user_id,
                agentType=agent_type,
                title=title or f"Chat with {agent_type}",
                status="ACTIVE",
                context=json.dumps(initial_context) if initial_context else None,
                messageCount=0
            )
            session.add(conversation)
            await session.commit()
            await session.refresh(conversation)

            logger.info(f"Created conversation {conversation.id} for user {user_id}")

            return self._conversation_to_dict(conversation)

    async def get_conversation(
        self,
        conversation_id: str,
        user_id: Optional[str] = None
    ) -> Optional[Dict[str, Any]]:
        """Get a conversation by ID, optionally verifying ownership"""
        async with get_db_session() as session:
            query = select(Conversation).where(Conversation.id == conversation_id)
            if user_id:
                query = query.where(Conversation.userId == user_id)

            result = await session.execute(query)
            conversation = result.scalar_one_or_none()

            if conversation:
                return self._conversation_to_dict(conversation)
            return None

    async def list_conversations(
        self,
        user_id: str,
        agent_type: Optional[str] = None,
        status: Optional[str] = None,
        limit: int = 20,
        offset: int = 0
    ) -> List[Dict[str, Any]]:
        """List conversations for a user"""
        async with get_db_session() as session:
            query = select(Conversation).where(Conversation.userId == user_id)

            if agent_type:
                query = query.where(Conversation.agentType == agent_type)
            if status:
                query = query.where(Conversation.status == status)

            query = query.order_by(desc(Conversation.lastMessageAt)).offset(offset).limit(limit)

            result = await session.execute(query)
            conversations = result.scalars().all()

            return [self._conversation_to_dict(c) for c in conversations]

    async def update_conversation(
        self,
        conversation_id: str,
        updates: Dict[str, Any]
    ) -> Optional[Dict[str, Any]]:
        """Update a conversation"""
        async with get_db_session() as session:
            # Build update dict
            update_data = {}
            if "title" in updates:
                update_data["title"] = updates["title"]
            if "status" in updates:
                update_data["status"] = updates["status"]
            if "context" in updates:
                update_data["context"] = json.dumps(updates["context"])

            if update_data:
                stmt = (
                    update(Conversation)
                    .where(Conversation.id == conversation_id)
                    .values(**update_data)
                )
                await session.execute(stmt)
                await session.commit()

            return await self.get_conversation(conversation_id)

    async def end_conversation(
        self,
        conversation_id: str,
        user_id: Optional[str] = None
    ) -> bool:
        """End/archive a conversation"""
        async with get_db_session() as session:
            query = (
                update(Conversation)
                .where(Conversation.id == conversation_id)
                .values(status="COMPLETED")
            )
            if user_id:
                query = query.where(Conversation.userId == user_id)

            result = await session.execute(query)
            await session.commit()

            return result.rowcount > 0

    async def delete_conversation(
        self,
        conversation_id: str,
        user_id: Optional[str] = None
    ) -> bool:
        """Permanently delete a conversation and all its messages"""
        from sqlalchemy import delete

        async with get_db_session() as session:
            # First verify the conversation exists and belongs to user
            query = select(Conversation).where(Conversation.id == conversation_id)
            if user_id:
                query = query.where(Conversation.userId == user_id)

            result = await session.execute(query)
            conversation = result.scalar_one_or_none()

            if not conversation:
                return False

            # Delete all messages in the conversation
            delete_messages = delete(Message).where(Message.conversationId == conversation_id)
            await session.execute(delete_messages)

            # Delete the conversation
            delete_conv = delete(Conversation).where(Conversation.id == conversation_id)
            await session.execute(delete_conv)

            await session.commit()

            logger.info(f"Deleted conversation {conversation_id} and all its messages")
            return True

    async def delete_all_conversations(
        self,
        user_id: str,
        agent_type: Optional[str] = None
    ) -> Dict[str, int]:
        """
        Delete all conversations and messages for a user.
        Optionally filter by agent type.

        Returns:
            Dict with counts of deleted conversations and messages
        """
        from sqlalchemy import delete

        async with get_db_session() as session:
            # Get all conversation IDs for the user
            query = select(Conversation.id).where(Conversation.userId == user_id)
            if agent_type:
                query = query.where(Conversation.agentType == agent_type)

            result = await session.execute(query)
            conversation_ids = [row[0] for row in result.fetchall()]

            if not conversation_ids:
                return {"conversations_deleted": 0, "messages_deleted": 0}

            # Delete all messages in these conversations
            delete_messages = delete(Message).where(Message.conversationId.in_(conversation_ids))
            msg_result = await session.execute(delete_messages)
            messages_deleted = msg_result.rowcount

            # Delete all conversations
            delete_convs = delete(Conversation).where(Conversation.id.in_(conversation_ids))
            conv_result = await session.execute(delete_convs)
            conversations_deleted = conv_result.rowcount

            await session.commit()

            logger.info(f"Deleted {conversations_deleted} conversations and {messages_deleted} messages for user {user_id}")

            return {
                "conversations_deleted": conversations_deleted,
                "messages_deleted": messages_deleted
            }

    async def clear_conversation_messages(
        self,
        conversation_id: str,
        user_id: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Clear all messages in a conversation but keep the conversation.
        Useful for "start fresh" functionality.

        Returns:
            Dict with count of deleted messages and refreshed conversation
        """
        from sqlalchemy import delete

        async with get_db_session() as session:
            # Verify the conversation exists and belongs to user
            query = select(Conversation).where(Conversation.id == conversation_id)
            if user_id:
                query = query.where(Conversation.userId == user_id)

            result = await session.execute(query)
            conversation = result.scalar_one_or_none()

            if not conversation:
                return None

            # Delete all messages
            delete_messages = delete(Message).where(Message.conversationId == conversation_id)
            msg_result = await session.execute(delete_messages)
            messages_deleted = msg_result.rowcount

            # Reset conversation message count
            stmt = (
                update(Conversation)
                .where(Conversation.id == conversation_id)
                .values(messageCount=0, lastMessageAt=None, context=None)
            )
            await session.execute(stmt)

            await session.commit()

            logger.info(f"Cleared {messages_deleted} messages from conversation {conversation_id}")

            return {
                "messages_deleted": messages_deleted,
                "conversation_id": conversation_id
            }

    async def add_message(
        self,
        conversation_id: str,
        role: str,
        content: str,
        metadata: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """Add a message to a conversation"""
        async with get_db_session() as session:
            message = Message(
                id=generate_id(),
                conversationId=conversation_id,
                role=role,
                content=content,
                metaData=json.dumps(metadata) if metadata else None
            )
            session.add(message)

            # Update conversation metadata
            stmt = (
                update(Conversation)
                .where(Conversation.id == conversation_id)
                .values(
                    messageCount=Conversation.messageCount + 1,
                    lastMessageAt=datetime.utcnow()
                )
            )
            await session.execute(stmt)

            await session.commit()
            await session.refresh(message)

            logger.info(f"Added message {message.id} to conversation {conversation_id}")

            return self._message_to_dict(message)

    async def get_messages(
        self,
        conversation_id: str,
        limit: int = 50,
        offset: int = 0
    ) -> List[Dict[str, Any]]:
        """Get messages for a conversation"""
        async with get_db_session() as session:
            query = (
                select(Message)
                .where(Message.conversationId == conversation_id)
                .order_by(Message.createdAt)
                .offset(offset)
                .limit(limit)
            )

            result = await session.execute(query)
            messages = result.scalars().all()

            return [self._message_to_dict(m) for m in messages]

    async def rate_message(
        self,
        message_id: str,
        rating: int,
        feedback: Optional[str] = None
    ) -> bool:
        """Rate a message"""
        async with get_db_session() as session:
            stmt = (
                update(Message)
                .where(Message.id == message_id)
                .values(rating=rating, feedback=feedback)
            )
            result = await session.execute(stmt)
            await session.commit()

            return result.rowcount > 0

    async def get_or_create_preferences(
        self,
        user_id: str
    ) -> Dict[str, Any]:
        """Get or create user preferences"""
        from app.db.models import User

        async with get_db_session() as session:
            # Verify user exists first
            user_query = select(User).where(User.id == user_id)
            user_result = await session.execute(user_query)
            user = user_result.scalar_one_or_none()

            if not user:
                raise ValueError(f"User with ID '{user_id}' not found. Please ensure you are logged in with a valid account.")

            query = select(UserPreferences).where(UserPreferences.userId == user_id)
            result = await session.execute(query)
            preferences = result.scalar_one_or_none()

            if not preferences:
                preferences = UserPreferences(id=generate_id(), userId=user_id)
                session.add(preferences)
                await session.commit()
                await session.refresh(preferences)

            return self._preferences_to_dict(preferences)

    async def update_preferences(
        self,
        user_id: str,
        updates: Dict[str, Any]
    ) -> Dict[str, Any]:
        """Update user preferences"""
        async with get_db_session() as session:
            # Ensure preferences exist
            await self.get_or_create_preferences(user_id)

            # Build update dict
            update_data = {}
            json_fields = ["preferredRoles", "preferredLocations", "industries", "companySize", "employmentType", "mustHaveSkills", "niceToHaveSkills", "dealBreakers"]
            string_fields = ["remotePreference", "jobSearchStatus", "experienceLevel", "salaryCurrency"]
            int_fields = ["salaryMin", "salaryMax"]

            for field in json_fields:
                if field in updates:
                    update_data[field] = json.dumps(updates[field]) if updates[field] else None

            for field in string_fields:
                if field in updates:
                    update_data[field] = updates[field]

            for field in int_fields:
                if field in updates:
                    update_data[field] = updates[field]

            if update_data:
                stmt = (
                    update(UserPreferences)
                    .where(UserPreferences.userId == user_id)
                    .values(**update_data)
                )
                await session.execute(stmt)
                await session.commit()

            return await self.get_or_create_preferences(user_id)

    def _conversation_to_dict(self, conversation: Conversation) -> Dict[str, Any]:
        """Convert conversation model to dictionary"""
        return {
            "id": conversation.id,
            "userId": conversation.userId,
            "agentType": conversation.agentType,
            "title": conversation.title,
            "status": conversation.status,
            "context": json.loads(conversation.context) if conversation.context else None,
            "messageCount": conversation.messageCount,
            "lastMessageAt": conversation.lastMessageAt.isoformat() if conversation.lastMessageAt else None,
            "createdAt": conversation.createdAt.isoformat() if conversation.createdAt else None,
            "updatedAt": conversation.updatedAt.isoformat() if conversation.updatedAt else None
        }

    def _message_to_dict(self, message: Message) -> Dict[str, Any]:
        """Convert message model to dictionary"""
        return {
            "id": message.id,
            "conversationId": message.conversationId,
            "role": message.role,
            "content": message.content,
            "metadata": json.loads(message.metaData) if message.metaData else None,
            "rating": message.rating,
            "feedback": message.feedback,
            "createdAt": message.createdAt.isoformat() if message.createdAt else None
        }

    def _preferences_to_dict(self, preferences: UserPreferences) -> Dict[str, Any]:
        """Convert preferences model to dictionary"""
        def parse_json_field(value):
            if value:
                try:
                    return json.loads(value)
                except:
                    return value
            return None

        return {
            "id": preferences.id,
            "userId": preferences.userId,
            "preferredRoles": parse_json_field(preferences.preferredRoles),
            "preferredLocations": parse_json_field(preferences.preferredLocations),
            "remotePreference": preferences.remotePreference,
            "industries": parse_json_field(preferences.industries),
            "companySize": parse_json_field(preferences.companySize),
            "salaryMin": preferences.salaryMin,
            "salaryMax": preferences.salaryMax,
            "salaryCurrency": preferences.salaryCurrency,
            "jobSearchStatus": preferences.jobSearchStatus,
            "experienceLevel": preferences.experienceLevel,
            "employmentType": parse_json_field(preferences.employmentType),
            "mustHaveSkills": parse_json_field(preferences.mustHaveSkills),
            "niceToHaveSkills": parse_json_field(preferences.niceToHaveSkills),
            "dealBreakers": parse_json_field(preferences.dealBreakers),
            "createdAt": preferences.createdAt.isoformat() if preferences.createdAt else None,
            "updatedAt": preferences.updatedAt.isoformat() if preferences.updatedAt else None
        }


# Global instance
conversation_service = ConversationService()
