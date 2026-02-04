"""
SQLAlchemy models that map to the Prisma schema used by the Next.js app.
These models are designed for READ/WRITE operations on the shared 'reviewer' database.
"""
from sqlalchemy import Column, String, Text, Float, DateTime, ForeignKey, Integer, Boolean
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import JSON
from datetime import datetime
import enum
from app.db.database import Base


# =============================================================================
# ENUMS - Matching Prisma schema defaults
# =============================================================================

class CVStatus(str, enum.Enum):
    """CV processing status - matches Prisma CV.status field"""
    UPLOADED = "UPLOADED"
    PARSING = "PARSING"
    PARSED = "PARSED"
    ANALYZING = "ANALYZING"
    ANALYZED = "ANALYZED"
    FAILED = "FAILED"


class AnalysisType(str, enum.Enum):
    """Analysis type - matches Prisma Analysis.type field"""
    OVERALL = "OVERALL"
    ATS = "ATS"
    SKILLS = "SKILLS"
    EXPERIENCE = "EXPERIENCE"
    EDUCATION = "EDUCATION"
    RECOMMENDATIONS = "RECOMMENDATIONS"


class SkillLevel(str, enum.Enum):
    """Skill proficiency level - matches Prisma CVSkill.level field"""
    BEGINNER = "BEGINNER"
    INTERMEDIATE = "INTERMEDIATE"
    ADVANCED = "ADVANCED"
    EXPERT = "EXPERT"


class JobMatchStatus(str, enum.Enum):
    """Job match status - matches Prisma JobMatch.status field"""
    SUGGESTED = "SUGGESTED"
    VIEWED = "VIEWED"
    INTERESTED = "INTERESTED"
    APPLIED = "APPLIED"
    REJECTED = "REJECTED"
    HIRED = "HIRED"


# =============================================================================
# USER MODEL - Read-only reference for foreign keys
# =============================================================================

class User(Base):
    """
    User model - maps to Prisma 'users' table.
    Used primarily for read operations and foreign key references.
    """
    __tablename__ = "users"

    id = Column(String(30), primary_key=True)  # CUID format
    email = Column(String(255), unique=True, nullable=False)
    firstName = Column(String(100), nullable=False)
    lastName = Column(String(100), nullable=False)
    role = Column(String(50), default="JOB_SEEKER", nullable=False)
    isActive = Column(Boolean, default=True, nullable=False)
    createdAt = Column(DateTime, default=datetime.utcnow, nullable=False)
    updatedAt = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    cvs = relationship("CV", back_populates="user")


# =============================================================================
# CV MODEL - Main CV document
# =============================================================================

class CV(Base):
    """
    CV model - maps to Prisma 'cvs' table.
    Stores uploaded CV documents and their metadata.
    """
    __tablename__ = "cvs"

    id = Column(String(30), primary_key=True)  # CUID format
    userId = Column(String(30), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)

    # File information
    fileName = Column(String(255), nullable=False)
    fileUrl = Column(String(500), nullable=False)
    fileSize = Column(Integer, nullable=False)
    mimeType = Column(String(100), nullable=False)
    contentHash = Column(String(64), nullable=True)

    # Processing status
    status = Column(String(50), default=CVStatus.UPLOADED.value, nullable=False)
    statusMessage = Column(String(500), nullable=True)
    processedAt = Column(DateTime, nullable=True)
    parsingVersion = Column(String(50), nullable=True)

    # Parsed content
    title = Column(String(255), nullable=True)
    summary = Column(Text, nullable=True)

    # Parsed contact info
    parsedEmail = Column(String(255), nullable=True)
    parsedPhone = Column(String(50), nullable=True)
    parsedLocation = Column(String(255), nullable=True)
    parsedLinkedIn = Column(String(500), nullable=True)

    # Raw text content
    rawText = Column(Text, nullable=True)

    # Structured JSON data
    parsedData = Column(Text, nullable=True)  # JSON stored as text

    # CV metadata
    isPrimary = Column(Boolean, default=False, nullable=False)
    isPublic = Column(Boolean, default=False, nullable=False)

    # Soft delete
    deletedAt = Column(DateTime, nullable=True)

    # Timestamps
    createdAt = Column(DateTime, default=datetime.utcnow, nullable=False)
    updatedAt = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="cvs")
    skills = relationship("CVSkill", back_populates="cv", cascade="all, delete-orphan")
    experiences = relationship("Experience", back_populates="cv", cascade="all, delete-orphan")
    educations = relationship("Education", back_populates="cv", cascade="all, delete-orphan")
    certifications = relationship("Certification", back_populates="cv", cascade="all, delete-orphan")
    analyses = relationship("Analysis", back_populates="cv", cascade="all, delete-orphan")
    jobMatches = relationship("JobMatch", back_populates="cv", cascade="all, delete-orphan")


# =============================================================================
# SKILL MODEL - Master skill database
# =============================================================================

class Skill(Base):
    """
    Skill model - maps to Prisma 'skills' table.
    Standardized skill taxonomy for matching.
    """
    __tablename__ = "skills"

    id = Column(String(30), primary_key=True)  # CUID format
    name = Column(String(255), unique=True, nullable=False)
    slug = Column(String(255), unique=True, nullable=False)
    category = Column(String(100), nullable=True)
    subcategory = Column(String(100), nullable=True)
    description = Column(Text, nullable=True)
    isVerified = Column(Boolean, default=False, nullable=False)

    parentSkillId = Column(String(30), ForeignKey("skills.id"), nullable=True)

    createdAt = Column(DateTime, default=datetime.utcnow, nullable=False)
    updatedAt = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    cvSkills = relationship("CVSkill", back_populates="skill")
    jobSkills = relationship("JobSkill", back_populates="skill")


# =============================================================================
# CV SKILL MODEL - Junction table for CV-Skill relationship
# =============================================================================

class CVSkill(Base):
    """
    CVSkill model - maps to Prisma 'cv_skills' table.
    Links CVs to Skills with proficiency metadata.
    """
    __tablename__ = "cv_skills"

    id = Column(String(30), primary_key=True)  # CUID format
    cvId = Column(String(30), ForeignKey("cvs.id", ondelete="CASCADE"), nullable=False, index=True)
    skillId = Column(String(30), ForeignKey("skills.id", ondelete="CASCADE"), nullable=False, index=True)

    level = Column(String(50), default=SkillLevel.INTERMEDIATE.value, nullable=False)
    yearsOfExperience = Column(Float, nullable=True)
    confidence = Column(Float, nullable=True)  # AI confidence score (0-1)
    mentions = Column(Integer, default=1, nullable=False)
    context = Column(Text, nullable=True)
    isVerified = Column(Boolean, default=False, nullable=False)

    createdAt = Column(DateTime, default=datetime.utcnow, nullable=False)
    updatedAt = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    cv = relationship("CV", back_populates="skills")
    skill = relationship("Skill", back_populates="cvSkills")


# =============================================================================
# EXPERIENCE MODEL - Work experience from CVs
# =============================================================================

class Experience(Base):
    """
    Experience model - maps to Prisma 'experiences' table.
    Work history entries extracted from CVs.
    """
    __tablename__ = "experiences"

    id = Column(String(30), primary_key=True)  # CUID format
    cvId = Column(String(30), ForeignKey("cvs.id", ondelete="CASCADE"), nullable=False, index=True)

    jobTitle = Column(String(255), nullable=False)
    companyName = Column(String(255), nullable=False)
    location = Column(String(255), nullable=True)

    startDate = Column(DateTime, nullable=True)
    endDate = Column(DateTime, nullable=True)
    isCurrent = Column(Boolean, default=False, nullable=False)

    description = Column(Text, nullable=True)
    achievements = Column(Text, nullable=True)  # JSON array as text
    employmentType = Column(String(50), nullable=True)
    displayOrder = Column(Integer, default=0, nullable=False)

    createdAt = Column(DateTime, default=datetime.utcnow, nullable=False)
    updatedAt = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    cv = relationship("CV", back_populates="experiences")


# =============================================================================
# EDUCATION MODEL - Education history from CVs
# =============================================================================

class Education(Base):
    """
    Education model - maps to Prisma 'educations' table.
    Educational background extracted from CVs.
    """
    __tablename__ = "educations"

    id = Column(String(30), primary_key=True)  # CUID format
    cvId = Column(String(30), ForeignKey("cvs.id", ondelete="CASCADE"), nullable=False, index=True)

    institution = Column(String(255), nullable=False)
    location = Column(String(255), nullable=True)
    degree = Column(String(100), nullable=True)
    fieldOfStudy = Column(String(255), nullable=True)

    startDate = Column(DateTime, nullable=True)
    endDate = Column(DateTime, nullable=True)
    isCompleted = Column(Boolean, default=True, nullable=False)

    gpa = Column(Float, nullable=True)
    honors = Column(String(255), nullable=True)
    activities = Column(Text, nullable=True)  # JSON array as text
    description = Column(Text, nullable=True)
    displayOrder = Column(Integer, default=0, nullable=False)

    createdAt = Column(DateTime, default=datetime.utcnow, nullable=False)
    updatedAt = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    cv = relationship("CV", back_populates="educations")


# =============================================================================
# CERTIFICATION MODEL - Professional certifications from CVs
# =============================================================================

class Certification(Base):
    """
    Certification model - maps to Prisma 'certifications' table.
    Professional certifications extracted from CVs.
    """
    __tablename__ = "certifications"

    id = Column(String(30), primary_key=True)  # CUID format
    cvId = Column(String(30), ForeignKey("cvs.id", ondelete="CASCADE"), nullable=False, index=True)

    name = Column(String(255), nullable=False)
    issuingOrg = Column(String(255), nullable=False)
    credentialId = Column(String(255), nullable=True)
    credentialUrl = Column(String(500), nullable=True)

    issueDate = Column(DateTime, nullable=True)
    expiryDate = Column(DateTime, nullable=True)
    isExpired = Column(Boolean, default=False, nullable=False)

    description = Column(Text, nullable=True)

    createdAt = Column(DateTime, default=datetime.utcnow, nullable=False)
    updatedAt = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    cv = relationship("CV", back_populates="certifications")


# =============================================================================
# COMPANY MODEL - Employer organizations
# =============================================================================

class Company(Base):
    """
    Company model - maps to Prisma 'companies' table.
    Organizations that post jobs.
    """
    __tablename__ = "companies"

    id = Column(String(30), primary_key=True)  # CUID format
    name = Column(String(255), nullable=False)
    slug = Column(String(255), unique=True, nullable=False)
    description = Column(Text, nullable=True)
    industry = Column(String(100), nullable=True)
    size = Column(String(50), nullable=True)
    foundedYear = Column(Integer, nullable=True)

    website = Column(String(500), nullable=True)
    email = Column(String(255), nullable=True)
    phone = Column(String(50), nullable=True)
    address = Column(String(500), nullable=True)
    city = Column(String(100), nullable=True)
    state = Column(String(100), nullable=True)
    country = Column(String(100), nullable=True)
    postalCode = Column(String(20), nullable=True)

    logoUrl = Column(String(500), nullable=True)
    bannerUrl = Column(String(500), nullable=True)
    brandColor = Column(String(10), nullable=True)

    isVerified = Column(Boolean, default=False, nullable=False)
    verifiedAt = Column(DateTime, nullable=True)

    createdAt = Column(DateTime, default=datetime.utcnow, nullable=False)
    updatedAt = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    deletedAt = Column(DateTime, nullable=True)

    # Relationships
    jobs = relationship("Job", back_populates="company")


# =============================================================================
# JOB MODEL - Job postings
# =============================================================================

class Job(Base):
    """
    Job model - maps to Prisma 'jobs' table.
    Job postings created by employers.
    """
    __tablename__ = "jobs"

    id = Column(String(30), primary_key=True)  # CUID format
    employerId = Column(String(30), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    companyId = Column(String(30), ForeignKey("companies.id"), nullable=True, index=True)

    title = Column(String(255), nullable=False)
    slug = Column(String(255), unique=True, nullable=False)
    description = Column(Text, nullable=False)

    employmentType = Column(String(50), default="FULL_TIME", nullable=False)
    experienceLevel = Column(String(50), nullable=True)

    location = Column(String(255), nullable=True)
    isRemote = Column(Boolean, default=False, nullable=False)
    remoteType = Column(String(50), nullable=True)

    salaryMin = Column(Integer, nullable=True)
    salaryMax = Column(Integer, nullable=True)
    salaryCurrency = Column(String(10), default="USD", nullable=False)
    salaryPeriod = Column(String(20), default="yearly", nullable=False)
    showSalary = Column(Boolean, default=True, nullable=False)
    benefits = Column(Text, nullable=True)  # JSON array as text

    requirements = Column(Text, nullable=True)
    responsibilities = Column(Text, nullable=True)
    qualifications = Column(Text, nullable=True)

    applicationUrl = Column(String(500), nullable=True)
    applicationEmail = Column(String(255), nullable=True)

    status = Column(String(50), default="DRAFT", nullable=False)
    publishedAt = Column(DateTime, nullable=True)
    expiresAt = Column(DateTime, nullable=True)

    viewCount = Column(Integer, default=0, nullable=False)
    applicationCount = Column(Integer, default=0, nullable=False)

    deletedAt = Column(DateTime, nullable=True)

    createdAt = Column(DateTime, default=datetime.utcnow, nullable=False)
    updatedAt = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    company = relationship("Company", back_populates="jobs")
    skills = relationship("JobSkill", back_populates="job", cascade="all, delete-orphan")
    matches = relationship("JobMatch", back_populates="job", cascade="all, delete-orphan")


# =============================================================================
# JOB SKILL MODEL - Junction table for Job-Skill relationship
# =============================================================================

class JobSkill(Base):
    """
    JobSkill model - maps to Prisma 'job_skills' table.
    Links Jobs to required Skills with priority metadata.
    """
    __tablename__ = "job_skills"

    id = Column(String(30), primary_key=True)  # CUID format
    jobId = Column(String(30), ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False, index=True)
    skillId = Column(String(30), ForeignKey("skills.id", ondelete="CASCADE"), nullable=False, index=True)

    isRequired = Column(Boolean, default=True, nullable=False)
    minimumLevel = Column(String(50), default=SkillLevel.INTERMEDIATE.value, nullable=False)
    yearsRequired = Column(Integer, nullable=True)
    priority = Column(Integer, default=1, nullable=False)

    createdAt = Column(DateTime, default=datetime.utcnow, nullable=False)
    updatedAt = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    job = relationship("Job", back_populates="skills")
    skill = relationship("Skill", back_populates="jobSkills")


# =============================================================================
# JOB MATCH MODEL - AI-generated matches between CVs and jobs
# =============================================================================

class JobMatch(Base):
    """
    JobMatch model - maps to Prisma 'job_matches' table.
    AI-generated matches between candidates and job postings.
    """
    __tablename__ = "job_matches"

    id = Column(String(30), primary_key=True)  # CUID format
    cvId = Column(String(30), ForeignKey("cvs.id", ondelete="CASCADE"), nullable=False, index=True)
    jobId = Column(String(30), ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False, index=True)

    # Match scoring
    overallScore = Column(Float, nullable=False)  # 0-100
    skillScore = Column(Float, nullable=True)
    experienceScore = Column(Float, nullable=True)
    educationScore = Column(Float, nullable=True)

    # Detailed match data (JSON)
    matchDetails = Column(Text, nullable=True)
    strengths = Column(Text, nullable=True)  # JSON array
    gaps = Column(Text, nullable=True)  # JSON array

    # Status
    status = Column(String(50), default=JobMatchStatus.SUGGESTED.value, nullable=False)

    # Interaction tracking
    employerViewed = Column(Boolean, default=False, nullable=False)
    employerViewedAt = Column(DateTime, nullable=True)
    candidateViewed = Column(Boolean, default=False, nullable=False)
    candidateViewedAt = Column(DateTime, nullable=True)

    # Notes
    employerNotes = Column(Text, nullable=True)
    candidateNotes = Column(Text, nullable=True)
    statusHistory = Column(Text, nullable=True)  # JSON array

    createdAt = Column(DateTime, default=datetime.utcnow, nullable=False)
    updatedAt = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    cv = relationship("CV", back_populates="jobMatches")
    job = relationship("Job", back_populates="matches")


# =============================================================================
# ANALYSIS MODEL - AI-generated analysis results for CVs
# =============================================================================

class Analysis(Base):
    """
    Analysis model - maps to Prisma 'analyses' table.
    Stores AI-generated insights and recommendations.
    """
    __tablename__ = "analyses"

    id = Column(String(30), primary_key=True)  # CUID format
    cvId = Column(String(30), ForeignKey("cvs.id", ondelete="CASCADE"), nullable=False, index=True)

    type = Column(String(50), nullable=False)  # AnalysisType
    version = Column(Integer, default=1, nullable=False)

    score = Column(Float, nullable=True)  # 0-100
    grade = Column(String(10), nullable=True)  # A, B, C, D, F

    summary = Column(Text, nullable=True)
    findings = Column(Text, nullable=False)  # JSON structure
    recommendations = Column(Text, nullable=True)  # JSON array

    modelVersion = Column(String(50), nullable=True)
    processingTime = Column(Integer, nullable=True)  # milliseconds
    confidence = Column(Float, nullable=True)  # 0-1

    isLatest = Column(Boolean, default=True, nullable=False)

    createdAt = Column(DateTime, default=datetime.utcnow, nullable=False)
    updatedAt = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    cv = relationship("CV", back_populates="analyses")


# =============================================================================
# CONVERSATION MODEL - Chat conversations with AI agents
# =============================================================================

class Conversation(Base):
    """
    Conversation model - maps to Prisma 'conversations' table.
    Chat sessions between users and AI agents (Jarvis/Friday).
    """
    __tablename__ = "conversations"

    id = Column(String(30), primary_key=True)  # CUID format
    userId = Column(String(30), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)

    agentType = Column(String(20), default="JARVIS", nullable=False)  # JARVIS, FRIDAY
    title = Column(String(255), nullable=True)
    status = Column(String(20), default="ACTIVE", nullable=False)  # ACTIVE, COMPLETED, ARCHIVED
    context = Column(Text, nullable=True)  # JSON context data

    messageCount = Column(Integer, default=0, nullable=False)
    lastMessageAt = Column(DateTime, nullable=True)

    createdAt = Column(DateTime, default=datetime.utcnow, nullable=False)
    updatedAt = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    messages = relationship("Message", back_populates="conversation", cascade="all, delete-orphan")


# =============================================================================
# MESSAGE MODEL - Individual chat messages
# =============================================================================

class Message(Base):
    """
    Message model - maps to Prisma 'messages' table.
    Individual messages in a conversation.
    """
    __tablename__ = "messages"

    id = Column(String(30), primary_key=True)  # CUID format
    conversationId = Column(String(30), ForeignKey("conversations.id", ondelete="CASCADE"), nullable=False, index=True)

    role = Column(String(20), nullable=False)  # USER, ASSISTANT, SYSTEM
    content = Column(Text, nullable=False)
    metaData = Column(Text, name="metadata", nullable=True)  # JSON metadata

    rating = Column(Integer, nullable=True)  # 1-5 rating
    feedback = Column(Text, nullable=True)

    createdAt = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    conversation = relationship("Conversation", back_populates="messages")


# =============================================================================
# USER PREFERENCES MODEL - Career preferences from conversations
# =============================================================================

class UserPreferences(Base):
    """
    UserPreferences model - maps to Prisma 'user_preferences' table.
    Career preferences learned through AI conversations.
    """
    __tablename__ = "user_preferences"

    id = Column(String(30), primary_key=True)  # CUID format
    userId = Column(String(30), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)

    # Job search preferences
    preferredRoles = Column(Text, nullable=True)  # JSON array
    preferredLocations = Column(Text, nullable=True)  # JSON array
    remotePreference = Column(String(20), default="ANY", nullable=False)
    industries = Column(Text, nullable=True)  # JSON array
    companySize = Column(Text, nullable=True)  # JSON array

    # Salary expectations
    salaryMin = Column(Integer, nullable=True)
    salaryMax = Column(Integer, nullable=True)
    salaryCurrency = Column(String(10), default="USD", nullable=False)

    # Job search status
    jobSearchStatus = Column(String(20), default="ACTIVE", nullable=False)
    experienceLevel = Column(String(20), nullable=True)
    employmentType = Column(Text, nullable=True)  # JSON array

    # Additional preferences
    mustHaveSkills = Column(Text, nullable=True)  # JSON array
    niceToHaveSkills = Column(Text, nullable=True)  # JSON array
    dealBreakers = Column(Text, nullable=True)  # JSON array

    createdAt = Column(DateTime, default=datetime.utcnow, nullable=False)
    updatedAt = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


# =============================================================================
# MOCK INTERVIEW MODEL - AI-powered interview sessions
# =============================================================================

class MockInterview(Base):
    """
    MockInterview model - maps to Prisma 'mock_interviews' table.
    AI-conducted mock interview sessions.
    """
    __tablename__ = "mock_interviews"

    id = Column(String(30), primary_key=True)  # CUID format
    userId = Column(String(30), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)

    jobType = Column(String(100), nullable=False)
    difficulty = Column(String(20), default="MEDIUM", nullable=False)
    focusAreas = Column(Text, nullable=True)  # JSON array
    interviewType = Column(String(30), default="GENERAL", nullable=False)

    questions = Column(Text, nullable=True)  # JSON array of Q&A

    # Scoring
    overallScore = Column(Float, nullable=True)
    technicalScore = Column(Float, nullable=True)
    communicationScore = Column(Float, nullable=True)
    problemSolvingScore = Column(Float, nullable=True)

    # Feedback
    feedback = Column(Text, nullable=True)
    strengths = Column(Text, nullable=True)  # JSON array
    improvements = Column(Text, nullable=True)  # JSON array

    status = Column(String(20), default="STARTED", nullable=False)

    startedAt = Column(DateTime, default=datetime.utcnow, nullable=False)
    completedAt = Column(DateTime, nullable=True)

    createdAt = Column(DateTime, default=datetime.utcnow, nullable=False)
    updatedAt = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


# =============================================================================
# CANDIDATE OUTREACH MODEL - Recruiter outreach tracking
# =============================================================================

class CandidateOutreach(Base):
    """
    CandidateOutreach model - maps to Prisma 'candidate_outreach' table.
    Tracks recruiter messages sent to candidates.
    """
    __tablename__ = "candidate_outreach"

    id = Column(String(30), primary_key=True)  # CUID format
    employerId = Column(String(30), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    candidateId = Column(String(30), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    jobId = Column(String(30), ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False, index=True)

    subject = Column(String(255), nullable=True)
    message = Column(Text, nullable=False)
    personalization = Column(Text, nullable=True)  # JSON

    status = Column(String(20), default="DRAFT", nullable=False)

    sentAt = Column(DateTime, nullable=True)
    openedAt = Column(DateTime, nullable=True)
    respondedAt = Column(DateTime, nullable=True)
    response = Column(Text, nullable=True)

    generatedBy = Column(String(20), default="AI", nullable=False)
    templateId = Column(String(30), nullable=True)

    createdAt = Column(DateTime, default=datetime.utcnow, nullable=False)
    updatedAt = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


# =============================================================================
# CANDIDATE SEARCH MODEL - Saved recruiter searches
# =============================================================================

class CandidateSearch(Base):
    """
    CandidateSearch model - maps to Prisma 'candidate_searches' table.
    Saved candidate search queries by recruiters.
    """
    __tablename__ = "candidate_searches"

    id = Column(String(30), primary_key=True)  # CUID format
    employerId = Column(String(30), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    jobId = Column(String(30), ForeignKey("jobs.id"), nullable=True, index=True)

    criteria = Column(Text, nullable=False)  # JSON search criteria
    name = Column(String(255), nullable=True)

    resultCount = Column(Integer, default=0, nullable=False)
    results = Column(Text, nullable=True)  # JSON array

    isActive = Column(Boolean, default=True, nullable=False)
    lastRunAt = Column(DateTime, nullable=True)

    createdAt = Column(DateTime, default=datetime.utcnow, nullable=False)
    updatedAt = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


# =============================================================================
# JOB SOURCE MODEL - External job board configurations
# =============================================================================

class JobSource(Base):
    """
    JobSource model - maps to Prisma 'job_sources' table.
    External job board configurations.
    """
    __tablename__ = "job_sources"

    id = Column(String(30), primary_key=True)  # CUID format
    name = Column(String(255), unique=True, nullable=False)
    type = Column(String(50), default="API", nullable=False)  # API, RSS, SCRAPER, MANUAL
    config = Column(Text, nullable=True)  # JSON configuration
    lastSync = Column(DateTime, nullable=True)
    isActive = Column(Boolean, default=True, nullable=False)

    createdAt = Column(DateTime, default=datetime.utcnow, nullable=False)
    updatedAt = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    externalJobs = relationship("ExternalJob", back_populates="source", cascade="all, delete-orphan")


# =============================================================================
# EXTERNAL JOB MODEL - Aggregated external jobs
# =============================================================================

class ExternalJob(Base):
    """
    ExternalJob model - maps to Prisma 'external_jobs' table.
    Aggregated external jobs.
    """
    __tablename__ = "external_jobs"

    id = Column(String(30), primary_key=True)  # CUID format
    sourceId = Column(String(30), ForeignKey("job_sources.id", ondelete="CASCADE"), nullable=False, index=True)
    externalId = Column(String(255), nullable=False)  # ID from source

    title = Column(String(255), nullable=False)
    company = Column(String(255), nullable=False)
    location = Column(String(255), nullable=True)
    salary = Column(Text, nullable=True)  # JSON: {min, max, currency}
    description = Column(Text, nullable=False)
    url = Column(String(500), nullable=False)
    postedAt = Column(DateTime, nullable=False)
    expiresAt = Column(DateTime, nullable=True)
    processedAt = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    source = relationship("JobSource", back_populates="externalJobs")


# =============================================================================
# AUDIT LOG MODEL - System audit trail
# =============================================================================

class AuditLog(Base):
    """
    AuditLog model - maps to Prisma 'audit_logs' table.
    Tracks important system events.
    """
    __tablename__ = "audit_logs"

    id = Column(String(30), primary_key=True)  # CUID format
    userId = Column(String(30), nullable=True, index=True)
    userEmail = Column(String(255), nullable=True)

    action = Column(String(50), nullable=False, index=True)
    entityType = Column(String(50), nullable=False, index=True)
    entityId = Column(String(30), nullable=True)

    previousData = Column(Text, nullable=True)
    newData = Column(Text, nullable=True)

    ipAddress = Column(String(50), nullable=True)
    userAgent = Column(String(500), nullable=True)

    metaData = Column(Text, name="metadata", nullable=True)  # Renamed for reserved keyword

    createdAt = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)


# =============================================================================
# SYSTEM CONFIG MODEL - Application configuration
# =============================================================================

class SystemConfig(Base):
    """
    SystemConfig model - maps to Prisma 'system_configs' table.
    Stores application-level settings.
    """
    __tablename__ = "system_configs"

    id = Column(String(30), primary_key=True)  # CUID format
    key = Column(String(100), unique=True, nullable=False, index=True)
    value = Column(Text, nullable=False)
    description = Column(String(255), nullable=True)

    category = Column(String(50), default="general", nullable=False, index=True)

    isPublic = Column(Boolean, default=False, nullable=False)
    isEditable = Column(Boolean, default=True, nullable=False)

    createdAt = Column(DateTime, default=datetime.utcnow, nullable=False)
    updatedAt = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
