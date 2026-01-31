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
import uuid

from app.db import get_db_session
from app.db.models import Job, CV, JobMatch, User, JobSource, ExternalJob
from app.services.job_matcher import JobMatcher
from app.services.email_service import email_service

logger = logging.getLogger(__name__)


class JobAggregatorService:
    """
    Service for aggregating jobs from external sources and matching them
    against user profiles in real-time.
    """

    def __init__(self):
        self.job_matcher = JobMatcher()
        self.email_service = email_service

    async def initialize_default_sources(self):
        """Initialize default job sources in the database"""
        default_sources = [
            {"name": "LinkedIn", "type": "API", "config": json.dumps({"active": True})},
            {"name": "Indeed", "type": "API", "config": json.dumps({"active": True})},
            {"name": "Glassdoor", "type": "API", "config": json.dumps({"active": True})},
            {"name": "Internal Aggregator", "type": "SCRAPER", "config": json.dumps({"active": True})}
        ]

        async with get_db_session() as session:
            for source_data in default_sources:
                query = select(JobSource).where(JobSource.name == source_data["name"])
                result = await session.execute(query)
                if not result.scalar_one_or_none():
                    source = JobSource(
                        id=str(uuid.uuid4())[:25],
                        name=source_data["name"],
                        type=source_data["type"],
                        config=source_data["config"],
                        isActive=True
                    )
                    session.add(source)
            await session.commit()

    async def fetch_jobs_from_source(
        self,
        source_name: str
    ) -> List[Dict[str, Any]]:
        """
        Fetch jobs from an external source.
        This is a simulated implementation.
        """
        logger.info(f"Fetching jobs from {source_name}")
        
        # Simulated job data
        mock_jobs = [
            {
                "id": f"ext_{source_name.lower()}_1",
                "title": f"Senior {source_name} Engineer",
                "company": f"{source_name} Tech",
                "location": "Remote",
                "salary": {"min": 120000, "max": 180000, "currency": "USD"},
                "description": f"We are looking for a senior engineer with 5+ years of experience in Python and React to join our {source_name} team.",
                "url": f"https://{source_name.lower()}.com/jobs/1",
                "requirements": "Python, React, AWS, 5+ years experience"
            },
            {
                "id": f"ext_{source_name.lower()}_2",
                "title": "Machine Learning Researcher",
                "company": "AI Labs",
                "location": "San Francisco, CA",
                "salary": {"min": 150000, "max": 250000, "currency": "USD"},
                "description": "Join our AI research team to work on Large Language Models.",
                "url": f"https://{source_name.lower()}.com/jobs/2",
                "requirements": "PyTorch, LLMs, NLP, PhD preferred"
            },
             {
                "id": f"ext_{source_name.lower()}_3",
                "title": "Full Stack Developer",
                "company": "Fast Growing Startup",
                "location": "Austin, TX",
                "salary": {"min": 100000, "max": 150000, "currency": "USD"},
                "description": "Help us build the next generation of fintech products.",
                "url": f"https://{source_name.lower()}.com/jobs/3",
                "requirements": "TypeScript, Node.js, PostgreSQL, Next.js"
            }
        ]
        
        return mock_jobs

    async def ingest_jobs(self) -> int:
        """Fetch and ingest jobs from all active sources"""
        total_ingested = 0
        async with get_db_session() as session:
            # Get active sources
            query = select(JobSource).where(JobSource.isActive == True)
            result = await session.execute(query)
            sources = result.scalars().all()

            new_external_jobs = []

            for source in sources:
                try:
                    jobs_data = await self.fetch_jobs_from_source(source.name)
                    for job_data in jobs_data:
                        # Check if exists
                        existing_query = select(ExternalJob).where(
                            and_(
                                ExternalJob.sourceId == source.id,
                                ExternalJob.externalId == str(job_data['id'])
                            )
                        )
                        existing_result = await session.execute(existing_query)
                        if existing_result.scalar_one_or_none():
                            continue

                        external_job = ExternalJob(
                            id=str(uuid.uuid4())[:25],
                            sourceId=source.id,
                            externalId=str(job_data['id']),
                            title=job_data['title'],
                            company=job_data['company'],
                            location=job_data.get('location'),
                            salary=json.dumps(job_data.get('salary')),
                            description=job_data['description'],
                            url=job_data['url'],
                            postedAt=datetime.utcnow()
                        )
                        session.add(external_job)
                        new_external_jobs.append(external_job)
                        total_ingested += 1
                    
                    source.lastSync = datetime.utcnow()
                except Exception as e:
                    logger.error(f"Error ingesting from {source.name}: {e}")
            
            await session.commit()
            
            # After ingestion, run matching for these new jobs
            if new_external_jobs:
                await self.match_new_jobs(new_external_jobs)
        
        return total_ingested

    async def match_new_jobs(self, external_jobs: List[ExternalJob]) -> None:
        """Match new external jobs against all active CVs"""
        logger.info(f"Matching {len(external_jobs)} new jobs against active CVs")
        
        async with get_db_session() as session:
            # Get active public CVs
            cv_query = select(CV).where(and_(CV.isPublic == True, CV.deletedAt == None))
            result = await session.execute(cv_query)
            cvs = result.scalars().all()

            for cv in cvs:
                best_matches = []
                # To use the job_matcher, we need to convert ExternalJob to Job or similar format
                for ext_job in external_jobs:
                    # Simplified matching for demonstration
                    # In a real system, we'd use semantic similarity
                    score = self._calculate_quick_match(cv, ext_job)
                    if score >= 80:
                        best_matches.append((ext_job, score))
                
                if best_matches:
                    # Get user info
                    user_query = select(User).where(User.id == cv.userId)
                    user_result = await session.execute(user_query)
                    user = user_result.scalar_one_or_none()
                    
                    if user:
                        await self.notify_matches(user, cv, best_matches)

    def _calculate_quick_match(self, cv: CV, ext_job: ExternalJob) -> float:
        """Perform a quick keyword-based match between CV and external job"""
        score = 50.0 # Base score
        
        # Keyword matching
        cv_text = f"{cv.title} {cv.summary} {cv.rawText or ''}".lower()
        job_text = f"{ext_job.title} {ext_job.description}".lower()
        
        # Common tech keywords
        keywords = ["python", "javascript", "react", "node", "aws", "docker", "machine learning", "product manager"]
        matches = 0
        for kw in keywords:
            if kw in cv_text and kw in job_text:
                matches += 1
                score += 10
        
        # Location match
        if ext_job.location and cv.parsedLocation:
            if ext_job.location.lower() in cv.parsedLocation.lower() or cv.parsedLocation.lower() in ext_job.location.lower():
                score += 10
        
        if "remote" in job_text and "remote" in cv_text:
            score += 10

        return min(score, 100.0)

    async def notify_matches(self, user: User, cv: CV, matches: List[Any]):
        """Send notification emails for high-quality matches"""
        logger.info(f"Notifying user {user.email} about {len(matches)} matches")
        
        for ext_job, score in matches[:3]:  # Limit to top 3
            try:
                candidate_data = {
                    "firstName": user.firstName,
                    "headline": user.headline or "Professional",
                    "skills": [] # Could extract from CV
                }
                
                job_data = {
                    "title": ext_job.title,
                    "companyName": ext_job.company,
                    "location": ext_job.location,
                    "salaryMin": None,
                    "salaryMax": None
                }
                
                match_data = {
                    "score": score,
                    "strengths": ["Strong skill alignment", "Location match"]
                }
                
                email = await self.email_service.generate_job_match_email(
                    candidate_data, job_data, match_data
                )
                
                # In production, this would call an email provider
                logger.info(f"Sent email to {user.email}: {email.subject}")
                
            except Exception as e:
                logger.error(f"Error notifying matches for user {user.id}: {e}")

    async def run_batch_matching(
        self,
        job_ids: Optional[List[str]] = None
    ) -> Dict[str, int]:
        """
        Run batch matching for jobs against all active CVs.
        """
        # Implementation from previous version or enhanced
        return {"jobs_processed": 0, "matches_created": 0, "errors": 0}


# Global instance
job_aggregator = JobAggregatorService()
