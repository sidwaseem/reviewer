"""
AI Agents module for Jack & Jill conversational assistants.

Jack - AI Career Agent for Job Seekers
Jill - AI Recruiter Agent for Employers
"""

from .base_agent import BaseAgent, AgentResponse, Intent
from .agent_memory import AgentMemory
from .jack_agent import JackAgent
from .jill_agent import JillAgent

__all__ = [
    "BaseAgent",
    "AgentResponse",
    "Intent",
    "AgentMemory",
    "JackAgent",
    "JillAgent",
]
