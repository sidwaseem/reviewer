"""
Pydantic schemas for Chat API endpoints.
"""

from datetime import datetime
from enum import Enum
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class AgentType(str, Enum):
    """AI Agent types"""
    JARVIS = "JARVIS"
    FRIDAY = "FRIDAY"


class MessageRole(str, Enum):
    """Message role types"""
    USER = "USER"
    ASSISTANT = "ASSISTANT"
    SYSTEM = "SYSTEM"


class ConversationStatus(str, Enum):
    """Conversation status types"""
    ACTIVE = "ACTIVE"
    COMPLETED = "COMPLETED"
    ARCHIVED = "ARCHIVED"


# Request Schemas

class StartConversationRequest(BaseModel):
    """Request to start a new conversation"""
    agent_type: AgentType = Field(default=AgentType.JARVIS, description="Type of AI agent")
    initial_message: Optional[str] = Field(default=None, description="Optional first message")
    title: Optional[str] = Field(default=None, description="Optional conversation title")
    context: Optional[Dict[str, Any]] = Field(default=None, description="Initial context")


class SendMessageRequest(BaseModel):
    """Request to send a message"""
    conversation_id: str = Field(..., description="Conversation ID")
    message: str = Field(..., min_length=1, max_length=50000, description="Message content")


class FeedbackRequest(BaseModel):
    """Request to provide feedback on a message"""
    message_id: str = Field(..., description="Message ID")
    rating: int = Field(..., ge=1, le=5, description="Rating from 1-5")
    feedback: Optional[str] = Field(default=None, max_length=1000, description="Optional feedback text")


class UserPreferencesUpdate(BaseModel):
    """Request to update user preferences"""
    preferredRoles: Optional[List[str]] = None
    preferredLocations: Optional[List[str]] = None
    remotePreference: Optional[str] = Field(default=None, pattern="^(REMOTE|HYBRID|ONSITE|ANY)$")
    industries: Optional[List[str]] = None
    companySize: Optional[List[str]] = None
    salaryMin: Optional[int] = Field(default=None, ge=0)
    salaryMax: Optional[int] = Field(default=None, ge=0)
    salaryCurrency: Optional[str] = Field(default=None, max_length=3)
    jobSearchStatus: Optional[str] = Field(default=None, pattern="^(ACTIVE|PASSIVE|NOT_LOOKING)$")
    experienceLevel: Optional[str] = None
    employmentType: Optional[List[str]] = None
    mustHaveSkills: Optional[List[str]] = None
    niceToHaveSkills: Optional[List[str]] = None
    dealBreakers: Optional[List[str]] = None


# Response Schemas

class MessageResponse(BaseModel):
    """Message data in responses"""
    id: str
    conversation_id: str
    role: str
    content: str
    metadata: Optional[Dict[str, Any]] = None
    rating: Optional[int] = None
    feedback: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class JobSuggestion(BaseModel):
    """Job suggestion in chat response"""
    id: str
    title: str
    company: Optional[str] = None
    location: Optional[str] = None
    salary_range: Optional[str] = None
    is_remote: bool = False
    match_score: Optional[float] = None
    match_reasons: Optional[List[str]] = None


class CandidateSuggestion(BaseModel):
    """Candidate suggestion in chat response"""
    id: str
    name: Optional[str] = None
    title: Optional[str] = None
    skills: Optional[List[str]] = None
    experience_years: Optional[int] = None
    match_score: Optional[float] = None
    match_reasons: Optional[List[str]] = None


class StartConversationResponse(BaseModel):
    """Response after starting a conversation"""
    conversation_id: str
    agent_type: str
    title: str
    status: str
    initial_response: Optional[str] = None
    suggestions: Optional[List[str]] = None
    created_at: datetime


class SendMessageResponse(BaseModel):
    """Response after sending a message"""
    message_id: str
    conversation_id: str
    response: str
    suggestions: Optional[List[str]] = None
    jobs: Optional[List[JobSuggestion]] = None
    candidates: Optional[List[CandidateSuggestion]] = None
    metadata: Optional[Dict[str, Any]] = None
    created_at: datetime


class ConversationResponse(BaseModel):
    """Conversation data in responses"""
    id: str
    user_id: str
    agent_type: str
    title: Optional[str]
    status: str
    message_count: int
    last_message_at: Optional[datetime]
    created_at: datetime
    updated_at: Optional[datetime]


class ConversationHistoryResponse(BaseModel):
    """Response with conversation history"""
    conversation_id: str
    agent_type: str
    title: Optional[str]
    status: str
    messages: List[MessageResponse]
    total_count: int


class ConversationListResponse(BaseModel):
    """Response with list of conversations"""
    conversations: List[ConversationResponse]
    total_count: int
    limit: int
    offset: int


class UserPreferencesResponse(BaseModel):
    """User preferences response"""
    id: str
    user_id: str
    preferred_roles: Optional[List[str]] = None
    preferred_locations: Optional[List[str]] = None
    remote_preference: str
    industries: Optional[List[str]] = None
    company_size: Optional[List[str]] = None
    salary_min: Optional[int] = None
    salary_max: Optional[int] = None
    salary_currency: str
    job_search_status: str
    experience_level: Optional[str] = None
    employment_type: Optional[List[str]] = None
    must_have_skills: Optional[List[str]] = None
    nice_to_have_skills: Optional[List[str]] = None
    deal_breakers: Optional[List[str]] = None
    created_at: datetime
    updated_at: Optional[datetime]


class FeedbackResponse(BaseModel):
    """Response after submitting feedback"""
    success: bool
    message_id: str


class ErrorResponse(BaseModel):
    """Error response"""
    error: str
    detail: Optional[str] = None


# Audio Schemas

class AudioTranscribeResponse(BaseModel):
    """Response from audio transcription"""
    text: str
    language: Optional[str] = None
    duration_seconds: Optional[float] = None


class AudioSynthesizeRequest(BaseModel):
    """Request to synthesize text to speech"""
    text: str = Field(..., min_length=1, max_length=5000, description="Text to synthesize")
    voice: Optional[str] = Field(default=None, description="TTS voice (alloy, echo, fable, onyx, nova, shimmer)")


class InterviewEvaluation(BaseModel):
    """Interview evaluation report"""
    technical_score: int = Field(..., ge=0, le=100)
    communication_score: int = Field(..., ge=0, le=100)
    authenticity_score: int = Field(..., ge=0, le=100)
    overall_score: int = Field(..., ge=0, le=100)
    recommendation: str = Field(..., description="Strong Yes / Yes / Maybe / No / Strong No")
    strengths: List[str] = Field(default_factory=list)
    areas_for_improvement: List[str] = Field(default_factory=list)
    key_moments: List[str] = Field(default_factory=list)
    summary: str = Field(default="")
