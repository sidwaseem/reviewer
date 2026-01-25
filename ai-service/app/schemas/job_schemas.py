"""
Pydantic schemas for Job-related API requests and responses.
Compatible with the shared Prisma schema used by the Next.js app.
"""
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime


# =============================================================================
# JOB REQUEST SCHEMAS
# =============================================================================

class JobCreateRequest(BaseModel):
    """Request to create a new job posting (for AI service internal use)"""
    title: str = Field(..., min_length=1, max_length=255)
    description: str = Field(..., min_length=10)
    employer_id: str  # CUID of the employer user
    company_id: Optional[str] = None  # CUID of the company
    employment_type: str = "FULL_TIME"
    experience_level: Optional[str] = None
    location: Optional[str] = None
    is_remote: bool = False
    remote_type: Optional[str] = None
    salary_min: Optional[int] = None
    salary_max: Optional[int] = None
    salary_currency: str = "USD"
    salary_period: str = "yearly"
    requirements: Optional[str] = None
    responsibilities: Optional[str] = None
    qualifications: Optional[str] = None


class JobUpdateRequest(BaseModel):
    """Request to update a job posting"""
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, min_length=10)
    employment_type: Optional[str] = None
    experience_level: Optional[str] = None
    location: Optional[str] = None
    is_remote: Optional[bool] = None
    remote_type: Optional[str] = None
    salary_min: Optional[int] = None
    salary_max: Optional[int] = None
    requirements: Optional[str] = None
    responsibilities: Optional[str] = None
    qualifications: Optional[str] = None
    status: Optional[str] = None


# =============================================================================
# JOB RESPONSE SCHEMAS
# =============================================================================

class JobSkillResponse(BaseModel):
    """Skill required for a job"""
    skill_id: str
    skill_name: str
    is_required: bool = True
    minimum_level: str = "INTERMEDIATE"
    years_required: Optional[int] = None
    priority: int = 1


class CompanyResponse(BaseModel):
    """Company information"""
    id: str
    name: str
    slug: str
    industry: Optional[str] = None
    size: Optional[str] = None
    logo_url: Optional[str] = None


class JobResponse(BaseModel):
    """Full job response"""
    id: str  # CUID string
    title: str
    slug: str
    description: str
    employer_id: str
    company_id: Optional[str] = None
    company: Optional[CompanyResponse] = None
    employment_type: str
    experience_level: Optional[str] = None
    location: Optional[str] = None
    is_remote: bool = False
    remote_type: Optional[str] = None
    salary_min: Optional[int] = None
    salary_max: Optional[int] = None
    salary_currency: str = "USD"
    salary_period: str = "yearly"
    show_salary: bool = True
    benefits: Optional[List[str]] = None
    requirements: Optional[str] = None
    responsibilities: Optional[str] = None
    qualifications: Optional[str] = None
    status: str = "DRAFT"
    published_at: Optional[datetime] = None
    expires_at: Optional[datetime] = None
    view_count: int = 0
    application_count: int = 0
    skills: List[JobSkillResponse] = []
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class JobSummaryResponse(BaseModel):
    """Simplified job response for listings"""
    id: str
    title: str
    company_name: Optional[str] = None
    location: Optional[str] = None
    employment_type: str
    is_remote: bool = False
    salary_min: Optional[int] = None
    salary_max: Optional[int] = None
    salary_currency: str = "USD"
    status: str
    published_at: Optional[datetime] = None
    created_at: datetime


class JobListResponse(BaseModel):
    """Paginated list of jobs"""
    jobs: List[JobSummaryResponse]
    total: int
    page: int
    page_size: int


# =============================================================================
# JOB MATCHING SCHEMAS (for AI service)
# =============================================================================

class JobMatchingRequest(BaseModel):
    """Request to find matching jobs for a CV"""
    cv_id: str  # CUID string
    top_n: int = Field(default=10, ge=1, le=100)
    min_score: float = Field(default=0.0, ge=0, le=100)
    filters: Optional[Dict[str, Any]] = None  # Optional filters like location, salary, etc.


class JobMatchingResult(BaseModel):
    """Result of job matching for a single job"""
    job: JobSummaryResponse
    overall_score: float = Field(..., ge=0, le=100)
    skill_score: Optional[float] = None
    experience_score: Optional[float] = None
    education_score: Optional[float] = None
    strengths: List[str] = []
    gaps: List[str] = []
    match_details: Optional[Dict[str, Any]] = None
