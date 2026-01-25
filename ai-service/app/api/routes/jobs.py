from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.db import get_db, Job
from app.schemas.job_schemas import JobCreateRequest, JobUpdateRequest, JobResponse, JobListResponse
from app.utils.embeddings import embeddings_service
from typing import Optional

router = APIRouter()

@router.post("/create", response_model=JobResponse)
async def create_job(
    job_data: JobCreateRequest,
    db: AsyncSession = Depends(get_db)
):
    """
    Create a new job posting
    """
    try:
        # Generate embedding for semantic search
        job_text = f"{job_data.title} {job_data.description}"
        embedding = embeddings_service.generate_embedding(job_text)

        # Create job record
        job = Job(
            title=job_data.title,
            company=job_data.company,
            description=job_data.description,
            requirements=job_data.requirements,
            location=job_data.location,
            salary_range=job_data.salary_range,
            job_type=job_data.job_type,
            embedding=embedding,
            is_active=1
        )

        db.add(job)
        await db.commit()
        await db.refresh(job)

        return JobResponse.from_orm(job)

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to create job: {str(e)}")

@router.get("/list", response_model=JobListResponse)
async def list_jobs(
    page: int = 1,
    page_size: int = 20,
    active_only: bool = True,
    db: AsyncSession = Depends(get_db)
):
    """
    List all jobs with pagination
    """
    try:
        # Build query
        query = select(Job)
        if active_only:
            query = query.where(Job.is_active == 1)

        # Get total count
        count_result = await db.execute(query)
        total = len(count_result.scalars().all())

        # Apply pagination
        offset = (page - 1) * page_size
        query = query.offset(offset).limit(page_size)

        result = await db.execute(query)
        jobs = result.scalars().all()

        return JobListResponse(
            jobs=[JobResponse.from_orm(job) for job in jobs],
            total=total,
            page=page,
            page_size=page_size
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/{job_id}", response_model=JobResponse)
async def get_job(
    job_id: int,
    db: AsyncSession = Depends(get_db)
):
    """
    Get job details by ID
    """
    try:
        result = await db.execute(select(Job).where(Job.id == job_id))
        job = result.scalar_one_or_none()

        if not job:
            raise HTTPException(status_code=404, detail="Job not found")

        return JobResponse.from_orm(job)

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.put("/{job_id}", response_model=JobResponse)
async def update_job(
    job_id: int,
    job_data: JobUpdateRequest,
    db: AsyncSession = Depends(get_db)
):
    """
    Update job posting
    """
    try:
        result = await db.execute(select(Job).where(Job.id == job_id))
        job = result.scalar_one_or_none()
        
        if not job:
            raise HTTPException(status_code=404, detail="Job not found")
        
        # Update fields
        update_data = job_data.dict(exclude_unset=True)
        for field, value in update_data.items():
            setattr(job, field, value)
        
        # Regenerate embedding if title or description changed
        if "title" in update_data or "description" in update_data:
            job_text = f"{job.title} {job.description}"
            job.embedding = embeddings_service.generate_embedding(job_text)
        
        await db.commit()
        await db.refresh(job)
        
        return JobResponse.from_orm(job)
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/{job_id}")
async def delete_job(
    job_id: int,
    db: AsyncSession = Depends(get_db)
):
    """
    Soft delete job posting
    """
    try:
        result = await db.execute(select(Job).where(Job.id == job_id))
        job = result.scalar_one_or_none()
        
        if not job:
            raise HTTPException(status_code=404, detail="Job not found")
        
        # Soft delete
        job.is_active = 0
        await db.commit()
        
        return {"message": "Job deleted successfully", "job_id": job_id}
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
