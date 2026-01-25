"""
Job Management API Routes.
Works with the shared Prisma schema from the Next.js app.
Note: Jobs are primarily managed by the Next.js app. This service provides
read access for job matching and limited write access for AI-generated data.
"""
from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, func
from sqlalchemy.orm import joinedload
from app.db import get_db, Job, Company, JobSkill, Skill
from app.schemas.job_schemas import (
    JobResponse, JobSummaryResponse, JobListResponse,
    CompanyResponse, JobSkillResponse
)
from typing import Optional
import json
import logging

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/list", response_model=JobListResponse)
async def list_jobs(
    page: int = 1,
    page_size: int = 20,
    status: Optional[str] = "PUBLISHED",
    employment_type: Optional[str] = None,
    is_remote: Optional[bool] = None,
    db: AsyncSession = Depends(get_db)
):
    """
    List all jobs with pagination and filtering.
    Only shows non-deleted jobs.
    """
    try:
        # Build base query
        query = select(Job).where(Job.deletedAt.is_(None))

        # Apply filters
        if status:
            query = query.where(Job.status == status)
        if employment_type:
            query = query.where(Job.employmentType == employment_type)
        if is_remote is not None:
            query = query.where(Job.isRemote == is_remote)

        # Get total count
        count_query = select(func.count()).select_from(query.subquery())
        count_result = await db.execute(count_query)
        total = count_result.scalar() or 0

        # Apply pagination and ordering
        offset = (page - 1) * page_size
        query = query.order_by(Job.createdAt.desc()).offset(offset).limit(page_size)

        result = await db.execute(query)
        jobs = result.scalars().all()

        # Get company names for jobs
        company_ids = [job.companyId for job in jobs if job.companyId]
        companies_map = {}
        if company_ids:
            company_result = await db.execute(
                select(Company).where(Company.id.in_(company_ids))
            )
            companies = company_result.scalars().all()
            companies_map = {c.id: c.name for c in companies}

        job_summaries = [
            JobSummaryResponse(
                id=job.id,
                title=job.title,
                company_name=companies_map.get(job.companyId) if job.companyId else None,
                location=job.location,
                employment_type=job.employmentType,
                is_remote=job.isRemote,
                salary_min=job.salaryMin,
                salary_max=job.salaryMax,
                salary_currency=job.salaryCurrency,
                status=job.status,
                published_at=job.publishedAt,
                created_at=job.createdAt
            )
            for job in jobs
        ]

        return JobListResponse(
            jobs=job_summaries,
            total=total,
            page=page,
            page_size=page_size
        )

    except Exception as e:
        logger.error(f"Error listing jobs: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{job_id}", response_model=JobResponse)
async def get_job(
    job_id: str,
    db: AsyncSession = Depends(get_db)
):
    """
    Get detailed job information by ID.
    """
    try:
        # Get job with company
        result = await db.execute(
            select(Job).where(
                and_(
                    Job.id == job_id,
                    Job.deletedAt.is_(None)
                )
            )
        )
        job = result.scalar_one_or_none()

        if not job:
            raise HTTPException(status_code=404, detail="Job not found")

        # Get company if exists
        company_response = None
        if job.companyId:
            company_result = await db.execute(
                select(Company).where(Company.id == job.companyId)
            )
            company = company_result.scalar_one_or_none()
            if company:
                company_response = CompanyResponse(
                    id=company.id,
                    name=company.name,
                    slug=company.slug,
                    industry=company.industry,
                    size=company.size,
                    logo_url=company.logoUrl
                )

        # Get job skills
        skills_result = await db.execute(
            select(JobSkill, Skill)
            .join(Skill, JobSkill.skillId == Skill.id)
            .where(JobSkill.jobId == job_id)
        )
        job_skills = skills_result.all()

        skill_responses = [
            JobSkillResponse(
                skill_id=js.id,
                skill_name=skill.name,
                is_required=js.isRequired,
                minimum_level=js.minimumLevel,
                years_required=js.yearsRequired,
                priority=js.priority
            )
            for js, skill in job_skills
        ]

        # Parse benefits JSON if stored
        benefits = None
        if job.benefits:
            try:
                benefits = json.loads(job.benefits)
            except json.JSONDecodeError:
                benefits = [job.benefits]

        return JobResponse(
            id=job.id,
            title=job.title,
            slug=job.slug,
            description=job.description,
            employer_id=job.employerId,
            company_id=job.companyId,
            company=company_response,
            employment_type=job.employmentType,
            experience_level=job.experienceLevel,
            location=job.location,
            is_remote=job.isRemote,
            remote_type=job.remoteType,
            salary_min=job.salaryMin,
            salary_max=job.salaryMax,
            salary_currency=job.salaryCurrency,
            salary_period=job.salaryPeriod,
            show_salary=job.showSalary,
            benefits=benefits,
            requirements=job.requirements,
            responsibilities=job.responsibilities,
            qualifications=job.qualifications,
            status=job.status,
            published_at=job.publishedAt,
            expires_at=job.expiresAt,
            view_count=job.viewCount,
            application_count=job.applicationCount,
            skills=skill_responses,
            created_at=job.createdAt,
            updated_at=job.updatedAt
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting job {job_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/search/", response_model=JobListResponse)
async def search_jobs(
    q: str,
    page: int = 1,
    page_size: int = 20,
    db: AsyncSession = Depends(get_db)
):
    """
    Search jobs by title or description.
    """
    try:
        search_pattern = f"%{q}%"

        # Build search query
        query = select(Job).where(
            and_(
                Job.deletedAt.is_(None),
                Job.status == "PUBLISHED",
                (Job.title.ilike(search_pattern) | Job.description.ilike(search_pattern))
            )
        )

        # Get total count
        count_query = select(func.count()).select_from(query.subquery())
        count_result = await db.execute(count_query)
        total = count_result.scalar() or 0

        # Apply pagination
        offset = (page - 1) * page_size
        query = query.order_by(Job.createdAt.desc()).offset(offset).limit(page_size)

        result = await db.execute(query)
        jobs = result.scalars().all()

        # Get company names
        company_ids = [job.companyId for job in jobs if job.companyId]
        companies_map = {}
        if company_ids:
            company_result = await db.execute(
                select(Company).where(Company.id.in_(company_ids))
            )
            companies = company_result.scalars().all()
            companies_map = {c.id: c.name for c in companies}

        job_summaries = [
            JobSummaryResponse(
                id=job.id,
                title=job.title,
                company_name=companies_map.get(job.companyId) if job.companyId else None,
                location=job.location,
                employment_type=job.employmentType,
                is_remote=job.isRemote,
                salary_min=job.salaryMin,
                salary_max=job.salaryMax,
                salary_currency=job.salaryCurrency,
                status=job.status,
                published_at=job.publishedAt,
                created_at=job.createdAt
            )
            for job in jobs
        ]

        return JobListResponse(
            jobs=job_summaries,
            total=total,
            page=page,
            page_size=page_size
        )

    except Exception as e:
        logger.error(f"Error searching jobs: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))
