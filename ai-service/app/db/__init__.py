# Database package initialization
from app.db.database import Base, engine, get_db, AsyncSessionLocal, get_db_session
from app.db.models import (
    # Enums
    CVStatus,
    AnalysisType,
    SkillLevel,
    JobMatchStatus,
    # Models
    User,
    CV,
    Skill,
    CVSkill,
    Experience,
    Education,
    Certification,
    Company,
    Job,
    JobSkill,
    JobMatch,
    Analysis,
    # Chat Models
    Conversation,
    Message,
    UserPreferences,
    MockInterview,
    CandidateOutreach,
    CandidateSearch,
    JobSource,
    ExternalJob,
)

__all__ = [
    # Database
    "Base",
    "engine",
    "get_db",
    "get_db_session",
    "AsyncSessionLocal",
    # Enums
    "CVStatus",
    "AnalysisType",
    "SkillLevel",
    "JobMatchStatus",
    # Models
    "User",
    "CV",
    "Skill",
    "CVSkill",
    "Experience",
    "Education",
    "Certification",
    "Company",
    "Job",
    "JobSkill",
    "JobMatch",
    "Analysis",
    # Chat Models
    "Conversation",
    "Message",
    "UserPreferences",
    "MockInterview",
    "CandidateOutreach",
    "CandidateSearch",
    "JobSource",
    "ExternalJob",
]
