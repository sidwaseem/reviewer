"""
AI Agents module for Jack & Jill conversational assistants.

Jack - AI Career Agent for Job Seekers
Jill - AI Recruiter Agent for Employers

Uses LangChain agent architecture with memory for context-aware conversations.
"""

from .base_agent import BaseAgent, AgentResponse, Intent
from .agent_memory import AgentMemory, LangChainChatHistory, MemoryMessage
from .jack_agent import JackAgent
from .jill_agent import JillAgent

__all__ = [
    "BaseAgent",
    "AgentResponse",
    "Intent",
    "AgentMemory",
    "LangChainChatHistory",
    "MemoryMessage",
    "JackAgent",
    "JillAgent",
]
