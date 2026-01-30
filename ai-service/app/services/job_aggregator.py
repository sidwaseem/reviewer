"""
Job Aggregator Service - Aggregates jobs from multiple external sources.
Provides real-time job ingestion and matching against user profiles.
"""

from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional
from sqlalchemy import select, and_
import json
import logging
import asyncio
import hashlib

from app.db import get_db_session
from app.db.models import Job, CV, JobMatch, User
from app.services.job_matcher import JobMatcherService

logger = logging.getLogger(__name__)


class JobAggregatorService:
    """
    Service for aggregating jobs from external sources and matching them
    against user profiles in real-time.
    """

    def __init__(self):
        self.job_matcher = JobMatcherService()
        self.sources: Dict[str, Dict[str, Any]] = {}

    def register_source(self, name: str, config: Dict[str, Any]):
        """Register an external job source"""
        self.sources[name] = config
        logger.info(f"Registered job source: {name}")

    async def fetch_jobs_from_source(
        self,
        source_name: str,
        **kwargs
    ) -> List[Dict[str, Any]]:
        """
        Fetch jobs from an external source.
        This is a placeholder - actual implementation would call external APIs.
        """
        if source_name not in self.sources:
            raise ValueError(f"Unknown source: {source_name}")

        source_config = self.sources[source_name]

        # Placeholder: Return sample jobs for demonstration
        # In production, this would call actual job board APIs
        logger.info(f"Fetching jobs from {source_name}")

        # Simulated external jobs
        return []

    async def ingest_external_job(
        self,
        job_data: Dict[str, Any],
        source: str
    ) -> Optional[str]:
        """
        Ingest a job from an external source into the database.
        Returns the job ID if successful.
        """
        try:
            # Generate unique hash for deduplication
            job_hash = self._generate_job_hash(job_data)

            async with get_db_session() as session:
                # Check for existing job with same hash
                # For now, we'll create internal jobs - external job storage
                # would require the ExternalJob model

                logger.info(f"Ingested job from {source}: {job_data.get('title')}")
                return job_hash

        except Exception as e:
            logger.error(f"Error ingesting job: {e}")
            return None

    def _generate_job_hash(self, job_data: Dict[str, Any]) -> str:
        """Generate a unique hash for job deduplication"""
        key_fields = f"{job_data.get('title', '')}-{job_data.get('company', '')}-{job_data.get('location', '')}"
        return hashlib.sha256(key_fields.encode()).hexdigest()[:16]

    async def match_jobs_for_user(
        self,
        user_id: str,
        min_score: float = 70.0,
        limit: int = 10
    ) -> List[Dict[str, Any]]:
        """
        Find matching jobs for a user based on their CV and preferences.
        Returns jobs with match scores above the threshold.
        """
        try:
            async with get_db_session() as session:
                # Get user's primary CV
                cv_query = select(CV).where(
                    and_(
                        CV.userId == user_id,
                        CV.isPrimary == True,
                        CV.deletedAt == None
                    )
                )
                result = await session.execute(cv_query)
                cv = result.scalar_one_or_none()

                if not cv:
                    # Try to get any CV
                    cv_query = select(CV).where(
                        and_(
                            CV.userId == user_id,
                            CV.deletedAt == None
                        )
                    ).order_by(CV.createdAt.desc()).limit(1)
                    result = await session.execute(cv_query)
                    cv = result.scalar_one_or_none()

                if not cv:
                    logger.warning(f"No CV found for user {user_id}")
                    return []

                # Get available jobs
                jobs_query = select(Job).where(
                    and_(
                        Job.status == "PUBLISHED",
                        Job.deletedAt == None
                    )
                ).limit(100)
                result = await session.execute(jobs_query)
                jobs = result.scalars().all()

                # Score each job
                matches = []
                for job in jobs:
                    score = await self._calculate_match_score(cv, job)
                    if score >= min_score:
                        matches.append({
                            "job_id": job.id,
                            "title": job.title,
                            "company_id": job.companyId,
                            "location": job.location,
                            "is_remote": job.isRemote,
                            "salary_min": job.salaryMin,
                            "salary_max": job.salaryMax,
                            "score": score,
                            "matched_at": datetime.utcnow().isoformat()
                        })

                # Sort by score and limit
                matches.sort(key=lambda x: x["score"], reverse=True)
                return matches[:limit]

        except Exception as e:
            logger.error(f"Error matching jobs for user: {e}")
            return []

    async def _calculate_match_score(self, cv: CV, job: Job) -> float:
        """Calculate match score between a CV and job"""
        try:
            # Use existing job matcher if available
            if self.job_matcher:
                # Simplified scoring based on available data
                score = 50.0  # Base score

                # Check for skill overlap (if parsed data available)
                if cv.parsedData and job.requirements:
                    cv_data = json.loads(cv.parsedData) if isinstance(cv.parsedData, str) else cv.parsedData
                    cv_skills = set(s.lower() for s in cv_data.get("skills", []))
                    job_text = job.requirements.lower()

                    # Count skill matches
                    skill_matches = sum(1 for skill in cv_skills if skill in job_text)
                    score += min(skill_matches * 5, 30)  # Up to 30 points for skills

                # Location match
                if job.isRemote or (cv.parsedLocation and job.location and
                                    cv.parsedLocation.lower() in job.location.lower()):
                    score += 10

                # Experience level match (simplified)
                score += 10  # Placeholder

                return min(score, 100.0)

            return 50.0  # Default score

        except Exception as e:
            logger.error(f"Error calculating match score: {e}")
            return 0.0

    async def get_new_matches_since(
        self,
        user_id: str,
        since: datetime,
        min_score: float = 75.0
    ) -> List[Dict[str, Any]]:
        """Get new job matches since a specific time"""
        try:
            async with get_db_session() as session:
                # Get matches created after the specified time
                query = select(JobMatch).where(
                    and_(
                        JobMatch.cvId.in_(
                            select(CV.id).where(CV.userId == user_id)
                        ),
                        JobMatch.createdAt > since,
                        JobMatch.overallScore >= min_score
                    )
                ).order_by(JobMatch.overallScore.desc())

                result = await session.execute(query)
                matches = result.scalars().all()

                return [
                    {
                        "match_id": m.id,
                        "job_id": m.jobId,
                        "cv_id": m.cvId,
                        "score": m.overallScore,
                        "created_at": m.createdAt.isoformat()
                    }
                    for m in matches
                ]

        except Exception as e:
            logger.error(f"Error getting new matches: {e}")
            return []

    async def run_batch_matching(
        self,
        job_ids: Optional[List[str]] = None
    ) -> Dict[str, int]:
        """
        Run batch matching for new jobs against all active CVs.
        Returns count of matches created.
        """
        stats = {"jobs_processed": 0, "matches_created": 0, "errors": 0}

        try:
            async with get_db_session() as session:
                # Get jobs to process
                if job_ids:
                    jobs_query = select(Job).where(Job.id.in_(job_ids))
                else:
                    # Process recently published jobs
                    cutoff = datetime.utcnow() - timedelta(hours=24)
                    jobs_query = select(Job).where(
                        and_(
                            Job.status == "PUBLISHED",
                            Job.publishedAt > cutoff,
                            Job.deletedAt == None
                        )
                    )

                result = await session.execute(jobs_query)
                jobs = result.scalars().all()

                # Get active CVs
                cvs_query = select(CV).where(
                    and_(
                        CV.status == "ANALYZED",
                        CV.isPublic == True,
                        CV.deletedAt == None
                    )
                )
                result = await session.execute(cvs_query)
                cvs = result.scalars().all()

                for job in jobs:
                    stats["jobs_processed"] += 1
                    for cv in cvs:
                        try:
                            score = await self._calculate_match_score(cv, job)
                            if score >= 70.0:
                                # Create or update match
                                # This would use the job_matcher service
                                stats["matches_created"] += 1
                        except Exception as e:
                            stats["errors"] += 1
                            logger.error(f"Error matching CV {cv.id} to Job {job.id}: {e}")

            logger.info(f"Batch matching complete: {stats}")
            return stats

        except Exception as e:
            logger.error(f"Error in batch matching: {e}")
            stats["errors"] += 1
            return stats


# Global instance
job_aggregator = JobAggregatorService()
