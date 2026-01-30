"""
Agent memory management for maintaining conversation state and context.
"""

from dataclasses import dataclass, field
from datetime import datetime
from typing import Any, Dict, List, Optional
import json


@dataclass
class MemoryMessage:
    """A message stored in memory"""
    role: str  # USER, ASSISTANT, SYSTEM
    content: str
    timestamp: datetime = field(default_factory=datetime.utcnow)
    metadata: Dict[str, Any] = field(default_factory=dict)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "role": self.role,
            "content": self.content,
            "timestamp": self.timestamp.isoformat(),
            "metadata": self.metadata
        }

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "MemoryMessage":
        return cls(
            role=data["role"],
            content=data["content"],
            timestamp=datetime.fromisoformat(data["timestamp"]) if "timestamp" in data else datetime.utcnow(),
            metadata=data.get("metadata", {})
        )


class AgentMemory:
    """
    Manages conversation memory and learned preferences for an agent session.
    Maintains a sliding window of recent messages and accumulates user preferences.
    """

    def __init__(
        self,
        user_id: str,
        max_messages: int = 20,
        initial_context: Optional[Dict[str, Any]] = None
    ):
        self.user_id = user_id
        self.max_messages = max_messages
        self._messages: List[MemoryMessage] = []
        self._context: Dict[str, Any] = initial_context or {}
        self._preferences: Dict[str, Any] = {}
        self._session_start = datetime.utcnow()

    def add_message(
        self,
        role: str,
        content: str,
        metadata: Optional[Dict[str, Any]] = None
    ) -> MemoryMessage:
        """Add a message to memory"""
        message = MemoryMessage(
            role=role,
            content=content,
            metadata=metadata or {}
        )
        self._messages.append(message)

        # Trim to max messages (keep most recent)
        if len(self._messages) > self.max_messages:
            self._messages = self._messages[-self.max_messages:]

        return message

    def get_messages(self, limit: Optional[int] = None) -> List[MemoryMessage]:
        """Get recent messages, optionally limited"""
        if limit:
            return self._messages[-limit:]
        return self._messages.copy()

    def get_history_text(self, limit: int = 10) -> str:
        """Get conversation history as formatted text"""
        messages = self.get_messages(limit)
        history_lines = []

        for msg in messages:
            role_label = "User" if msg.role == "USER" else "Assistant"
            history_lines.append(f"{role_label}: {msg.content}")

        return "\n".join(history_lines)

    def get_context(self) -> Dict[str, Any]:
        """Get the current conversation context"""
        return self._context.copy()

    def update_context(self, key: str, value: Any):
        """Update a specific context value"""
        self._context[key] = value

    def merge_context(self, updates: Dict[str, Any]):
        """Merge multiple context updates"""
        for key, value in updates.items():
            if value is not None:
                # For lists, extend and deduplicate
                if key in self._context and isinstance(self._context[key], list) and isinstance(value, list):
                    self._context[key] = list(set(self._context[key] + value))
                else:
                    self._context[key] = value

    def get_preferences(self) -> Dict[str, Any]:
        """Get learned user preferences"""
        return self._preferences.copy()

    def update_preference(self, key: str, value: Any):
        """Update a user preference"""
        self._preferences[key] = value

    def merge_preferences(self, updates: Dict[str, Any]):
        """Merge multiple preference updates"""
        for key, value in updates.items():
            if value is not None:
                self._preferences[key] = value

    def clear_messages(self):
        """Clear message history but keep context and preferences"""
        self._messages = []

    def clear_all(self):
        """Clear all memory"""
        self._messages = []
        self._context = {}
        self._preferences = {}

    def get_summary(self) -> Dict[str, Any]:
        """Get a summary of the memory state"""
        return {
            "user_id": self.user_id,
            "message_count": len(self._messages),
            "session_duration_minutes": (datetime.utcnow() - self._session_start).total_seconds() / 60,
            "context_keys": list(self._context.keys()),
            "preferences_keys": list(self._preferences.keys())
        }

    def to_dict(self) -> Dict[str, Any]:
        """Serialize memory to dictionary"""
        return {
            "user_id": self.user_id,
            "messages": [m.to_dict() for m in self._messages],
            "context": self._context,
            "preferences": self._preferences,
            "session_start": self._session_start.isoformat()
        }

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "AgentMemory":
        """Deserialize memory from dictionary"""
        memory = cls(
            user_id=data["user_id"],
            initial_context=data.get("context", {})
        )
        memory._preferences = data.get("preferences", {})
        memory._messages = [
            MemoryMessage.from_dict(m) for m in data.get("messages", [])
        ]
        if "session_start" in data:
            memory._session_start = datetime.fromisoformat(data["session_start"])
        return memory

    def get_search_criteria(self) -> Dict[str, Any]:
        """
        Build search criteria from accumulated context and preferences.
        Useful for job matching or candidate searching.
        """
        criteria = {}

        # From context (current conversation)
        if self._context.get("job_titles"):
            criteria["roles"] = self._context["job_titles"]
        if self._context.get("locations"):
            criteria["locations"] = self._context["locations"]
        if self._context.get("skills"):
            criteria["skills"] = self._context["skills"]
        if self._context.get("salary"):
            criteria["salary"] = self._context["salary"]
        if self._context.get("remote_preference"):
            criteria["remote_preference"] = self._context["remote_preference"]
        if self._context.get("experience_years"):
            criteria["experience_years"] = self._context["experience_years"]

        # From preferences (learned over time)
        if not criteria.get("roles") and self._preferences.get("preferred_roles"):
            criteria["roles"] = self._preferences["preferred_roles"]
        if not criteria.get("locations") and self._preferences.get("preferred_locations"):
            criteria["locations"] = self._preferences["preferred_locations"]
        if self._preferences.get("salary_min"):
            if "salary" not in criteria:
                criteria["salary"] = {}
            criteria["salary"]["min"] = self._preferences["salary_min"]
        if self._preferences.get("salary_max"):
            if "salary" not in criteria:
                criteria["salary"] = {}
            criteria["salary"]["max"] = self._preferences["salary_max"]

        return criteria
