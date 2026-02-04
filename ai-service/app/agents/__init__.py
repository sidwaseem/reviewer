"""
AI Agents module for Jarvis & Friday conversational assistants.

Jarvis - AI Career Agent for Job Seekers
Friday - AI Recruiter Agent for Employers

Uses LangChain agent architecture with memory for context-aware conversations.
"""

from .base_agent import BaseAgent, AgentResponse, Intent
from .agent_memory import AgentMemory, LangChainChatHistory, MemoryMessage
from .jarvis_agent import JarvisAgent
from .friday_agent import FridayAgent

__all__ = [
    "BaseAgent",
    "AgentResponse",
    "Intent",
    "AgentMemory",
    "LangChainChatHistory",
    "MemoryMessage",
    "JarvisAgent",
    "FridayAgent",
]
