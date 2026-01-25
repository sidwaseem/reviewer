"""
Pydantic schemas for CV-related API requests and responses.
Compatible with the shared Prisma schema used by the Next.js app.
"""
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum


# =============================================================================
# ENUMS - Matching Prisma schema and SQLAlchemy models
# =============================================================================

class CVStatusEnum(str, Enum):
    """CV processing status"""
    UPLOADED = "UPLOADED"
    PARSING = "PARSING"
    PARSED = "PARSED"
    ANALYZING = "ANALYZING"
    ANALYZED = "ANALYZED"
    FAILED = "FAILED"


class AnalysisTypeEnum(str, Enum):
    """Analysis type"""
    OVERALL = "OVERALL"
    ATS = "ATS"
    SKILLS = "SKILLS"
    EXPERIENCE = "EXPERIENCE"
    EDUCATION = "EDUCATION"
    RECOMMENDATIONS = "RECOMMENDATIONS"


class SkillLevelEnum(str, Enum):
    """Skill proficiency level"""
    BEGINNER = "BEGINNER"
    INTERMEDIATE = "INTERMEDIATE"
    ADVANCED = "ADVANCED"
    EXPERT = "EXPERT"


class JobMatchStatusEnum(str, Enum):
    """Job match status"""
    SUGGESTED = "SUGGESTED"
    VIEWED = "VIEWED"
    INTERESTED = "INTERESTED"
    APPLIED = "APPLIED"
    REJECTED = "REJECTED"
    HIRED = "HIRED"


# =============================================================================
# EXTRACTED DATA SCHEMAS
# =============================================================================

class PersonalInfo(BaseModel):
    """Personal information extracted from CV"""
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    location: Optional[str] = None
    linkedin: Optional[str] = None
    github: Optional[str] = None
    portfolio: Optional[str] = None


class WorkExperience(BaseModel):
    """Work experience entry extracted from CV"""
    company: str
    role: str
    duration: str
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    achievements: List[str] = []
    technologies: List[str] = []


class EducationEntry(BaseModel):
    """Education entry extracted from CV"""
    institution: str
    degree: str
    field: Optional[str] = None
    year: Optional[str] = None
    gpa: Optional[str] = None


class ProfessionalInfo(BaseModel):
    """Professional information extracted from CV"""
    work_experience: List[WorkExperience] = []
    education: List[EducationEntry] = []
    projects: List[Dict[str, Any]] = []
    certifications: List[str] = []


class Skills(BaseModel):
    """Skills extracted from CV"""
    technical: List[str] = []
    soft: List[str] = []
    languages: List[str] = []
    tools: List[str] = []


class ATSBreakdown(BaseModel):
    """ATS score breakdown"""
    keyword_score: float = Field(..., ge=0, le=1)
    format_score: float = Field(..., ge=0, le=1)
    completeness_score: float = Field(..., ge=0, le=1)
    experience_score: float = Field(..., ge=0, le=1)
    skills_score: float = Field(..., ge=0, le=1)


# =============================================================================
# CV UPLOAD/ANALYSIS SCHEMAS
# =============================================================================

class CVUploadResponse(BaseModel):
    """Response after CV upload"""
    cv_id: str  # CUID string
    filename: str
    status: CVStatusEnum
    upload_date: datetime
    message: str = "CV uploaded successfully"


class CVAnalysisResponse(BaseModel):
    """Response with CV analysis results"""
    cv_id: str  # CUID string
    summary: Optional[str] = None
    personal_info: Optional[PersonalInfo] = None
    professional_info: Optional[ProfessionalInfo] = None
    skills: Optional[Skills] = None
    ats_score: Optional[float] = None
    ats_breakdown: Optional[ATSBreakdown] = None
    ats_suggestions: List[str] = []
    status: CVStatusEnum
    created_at: datetime


class AnalysisRequest(BaseModel):
    """Request to analyze a CV"""
    cv_id: str  # CUID string
    force_reanalysis: bool = False


# =============================================================================
# JOB MATCH SCHEMAS
# =============================================================================

class JobMatchResponse(BaseModel):
    """Single job match response"""
    job_id: str  # CUID string
    job_title: str
    company: str
    location: Optional[str] = None
    match_score: float = Field(..., ge=0, le=100)  # Changed to 0-100 to match Prisma
    skill_score: Optional[float] = None
    experience_score: Optional[float] = None
    education_score: Optional[float] = None
    match_breakdown: Dict[str, float] = {}
    match_reasons: List[str] = []
    strengths: List[str] = []
    gaps: List[str] = []


class JobMatchListResponse(BaseModel):
    """List of job matches for a CV"""
    cv_id: str  # CUID string
    matches: List[JobMatchResponse]
    total_matches: int


# =============================================================================
# RECOMMENDATION SCHEMAS
# =============================================================================

class RecommendationResponse(BaseModel):
    """Single recommendation"""
    id: str  # CUID string
    recommendation_type: str
    title: str
    content: str
    priority: int
    metadata: Optional[Dict[str, Any]] = None
    created_at: datetime


class RecommendationListResponse(BaseModel):
    """List of recommendations for a CV"""
    cv_id: str  # CUID string
    recommendations: List[RecommendationResponse]
    total_recommendations: int


# =============================================================================
# CV DETAIL SCHEMAS
# =============================================================================

class CVDetailResponse(BaseModel):
    """Detailed CV information"""
    id: str
    user_id: str
    filename: str
    file_url: str
    file_size: int
    mime_type: str
    status: CVStatusEnum
    title: Optional[str] = None
    summary: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class CVListResponse(BaseModel):
    """List of CVs"""
    cvs: List[CVDetailResponse]
    total: int
    page: int
    page_size: int
