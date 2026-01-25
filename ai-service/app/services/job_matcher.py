"""
Job matching service using semantic similarity and rule-based matching.
Optimized for local LLM usage with optional LLM-based reasons.
"""
from app.utils.embeddings import embeddings_service
from app.services.langchain_service import langchain_service
from app.schemas.cv_schemas import Skills, ProfessionalInfo
from app.db.models import Job
from langchain_core.prompts import ChatPromptTemplate
from typing import List, Dict, Tuple, Any, Optional
import json
import logging
import asyncio

logger = logging.getLogger(__name__)

# Configuration
MAX_JOBS_TO_PROCESS = 50  # Limit jobs processed to avoid timeout
USE_LLM_FOR_REASONS = False  # Set to True to use LLM for generating match reasons
LLM_REASON_TIMEOUT = 30  # Timeout for LLM reason generation


class JobMatcher:
    """Intelligent job matching service using semantic similarity and rule-based matching"""

    def __init__(self):
        self.embeddings_service = embeddings_service
        self.llm_service = langchain_service

    async def match_jobs(
        self,
        cv_summary: str,
        skills: Skills,
        professional_info: ProfessionalInfo,
        jobs: List[Job],
        top_n: int = 10,
        companies_map: Dict[str, str] = None,
        use_llm_reasons: bool = USE_LLM_FOR_REASONS,
        max_jobs: int = MAX_JOBS_TO_PROCESS
    ) -> List[Dict]:
        """
        Match CV against job listings.
        Returns list of matches with scores and explanations.

        Args:
            cv_summary: CV summary text
            skills: Extracted skills from CV
            professional_info: Professional info from CV
            jobs: List of Job model instances
            top_n: Maximum number of matches to return
            companies_map: Optional dict mapping company_id to company_name
            use_llm_reasons: Whether to use LLM for generating match reasons
            max_jobs: Maximum number of jobs to process (to avoid timeout)
        """
        if not jobs:
            return []

        companies_map = companies_map or {}

        # Limit jobs to process
        jobs_to_process = jobs[:max_jobs]
        if len(jobs) > max_jobs:
            logger.info(f"Processing {max_jobs} of {len(jobs)} jobs (limited)")

        # Create CV profile text for semantic matching
        cv_profile = self._create_cv_profile(cv_summary, skills, professional_info)
        cv_embedding = self.embeddings_service.generate_embedding(cv_profile)

        # Calculate matches for each job
        matches = []
        for i, job in enumerate(jobs_to_process):
            try:
                # Get company name from map or use placeholder
                company_name = companies_map.get(job.companyId, "Company") if job.companyId else "Company"

                match_score, breakdown, reasons = await self._calculate_job_match(
                    cv_profile, cv_embedding, skills, professional_info, job, company_name, use_llm_reasons
                )

                if match_score >= 0.3:  # Minimum threshold
                    matches.append({
                        "job_id": job.id,
                        "job_title": job.title,
                        "company": company_name,
                        "location": job.location,
                        "match_score": match_score,
                        "match_breakdown": breakdown,
                        "match_reasons": reasons
                    })

                # Log progress every 10 jobs
                if (i + 1) % 10 == 0:
                    logger.info(f"Processed {i + 1}/{len(jobs_to_process)} jobs")

            except Exception as e:
                logger.error(f"Error matching job {job.id}: {str(e)}")
                continue

        # Sort by match score and return top N
        matches.sort(key=lambda x: x["match_score"], reverse=True)
        return matches[:top_n]

    async def _calculate_job_match(
        self,
        cv_profile: str,
        cv_embedding: List[float],
        skills: Skills,
        professional_info: ProfessionalInfo,
        job: Job,
        company_name: str = "Company",
        use_llm_reasons: bool = False
    ) -> Tuple[float, Dict[str, float], List[str]]:
        """
        Calculate comprehensive match score for a single job.
        Returns: (overall_score, breakdown, reasons)
        """
        # 1. Semantic similarity (40% weight)
        job_text = f"{job.title} {job.description}"
        job_embedding = self.embeddings_service.generate_embedding(job_text)
        semantic_score = self.embeddings_service.calculate_cosine_similarity(
            cv_embedding, job_embedding
        )
        # Normalize from [-1, 1] to [0, 1]
        semantic_score = (semantic_score + 1) / 2

        # 2. Skills matching (35% weight)
        skills_score = self._calculate_skills_match(skills, job)

        # 3. Experience matching (25% weight)
        experience_score = self._calculate_experience_match(professional_info, job)

        # Calculate weighted overall score
        overall_score = (
            semantic_score * 0.40 +
            skills_score * 0.35 +
            experience_score * 0.25
        )

        # Generate match reasons (simple or LLM-based)
        if use_llm_reasons:
            reasons = await self._generate_match_reasons_llm(
                cv_profile, job, company_name, semantic_score, skills_score, experience_score
            )
        else:
            reasons = self._generate_match_reasons_simple(
                semantic_score, skills_score, experience_score, job.title
            )

        breakdown = {
            "semantic": round(semantic_score, 3),
            "skills": round(skills_score, 3),
            "experience": round(experience_score, 3)
        }

        return round(overall_score, 3), breakdown, reasons

    def _create_cv_profile(
        self,
        summary: str,
        skills: Skills,
        professional_info: ProfessionalInfo
    ) -> str:
        """Create a comprehensive CV profile text for embedding"""
        profile_parts = []

        if summary:
            profile_parts.append(f"Summary: {summary}")

        # Add skills
        all_skills = (
            skills.technical + skills.soft +
            skills.tools + skills.languages
        )
        if all_skills:
            profile_parts.append(f"Skills: {', '.join(all_skills)}")

        # Add experience
        if professional_info.work_experience:
            exp_texts = []
            for exp in professional_info.work_experience[:3]:  # Top 3 experiences
                exp_text = f"{exp.role} at {exp.company}"
                if exp.achievements:
                    exp_text += f": {' '.join(exp.achievements[:2])}"
                exp_texts.append(exp_text)
            profile_parts.append(f"Experience: {' | '.join(exp_texts)}")

        return " ".join(profile_parts)

    def _calculate_skills_match(self, cv_skills: Skills, job: Job) -> float:
        """Calculate skills overlap between CV and job requirements"""
        # Get all CV skills
        cv_skills_set = set(
            [s.lower() for s in (
                cv_skills.technical + cv_skills.soft +
                cv_skills.tools + cv_skills.languages
            )]
        )

        if not cv_skills_set:
            return 0.0

        # Extract skills from job text (requirements, qualifications, description)
        job_text_parts = [job.title, job.description]
        if job.requirements:
            job_text_parts.append(job.requirements)
        if job.qualifications:
            job_text_parts.append(job.qualifications)
        if job.responsibilities:
            job_text_parts.append(job.responsibilities)

        job_text = " ".join(job_text_parts).lower()

        # Find matching skills in job text
        job_skills_set = set()
        for skill in cv_skills_set:
            if skill in job_text:
                job_skills_set.add(skill)

        if not job_skills_set:
            return 0.5  # Neutral score if no specific skills matched

        # Calculate Jaccard similarity
        intersection = cv_skills_set.intersection(job_skills_set)
        union = cv_skills_set.union(job_skills_set)

        return len(intersection) / len(union) if union else 0.0

    def _calculate_experience_match(
        self,
        professional_info: ProfessionalInfo,
        job: Job
    ) -> float:
        """Calculate experience level match based on job's experienceLevel field"""
        num_positions = len(professional_info.work_experience)

        # Estimate years of experience (rough approximation)
        estimated_years = num_positions * 2  # Assume ~2 years per position

        # Map experience level to required years
        experience_level_years = {
            "Entry": 0,
            "Junior": 1,
            "Mid": 3,
            "Senior": 5,
            "Lead": 7,
            "Principal": 10,
            "Executive": 12
        }

        # Get required years from experienceLevel field
        required_years = 0
        if job.experienceLevel:
            required_years = experience_level_years.get(job.experienceLevel, 3)

        if required_years == 0:
            return 0.85  # Entry level, most candidates match

        # Calculate match (closer to required is better)
        if estimated_years >= required_years:
            # Has enough experience
            if estimated_years <= required_years * 1.5:
                return 1.0  # Perfect match
            else:
                return 0.8  # Overqualified
        else:
            # Under-qualified
            ratio = estimated_years / required_years
            return max(ratio, 0.3)  # Minimum 0.3 score

    def _generate_match_reasons_simple(
        self,
        semantic_score: float,
        skills_score: float,
        experience_score: float,
        job_title: str
    ) -> List[str]:
        """Generate simple match reasons based on scores (no LLM)"""
        reasons = []

        if semantic_score >= 0.7:
            reasons.append(f"Strong profile alignment with {job_title} requirements")
        elif semantic_score >= 0.5:
            reasons.append(f"Good profile match for {job_title}")

        if skills_score >= 0.7:
            reasons.append("Excellent skills match")
        elif skills_score >= 0.5:
            reasons.append("Good skills overlap")
        elif skills_score < 0.4:
            reasons.append("Consider developing additional relevant skills")

        if experience_score >= 0.8:
            reasons.append("Experience level is a great fit")
        elif experience_score >= 0.6:
            reasons.append("Experience level is appropriate")
        elif experience_score < 0.5:
            reasons.append("May need more experience for this role")

        if not reasons:
            reasons.append(f"Potential match for {job_title}")

        return reasons

    async def _generate_match_reasons_llm(
        self,
        cv_profile: str,
        job: Job,
        company_name: str,
        semantic_score: float,
        skills_score: float,
        experience_score: float
    ) -> List[str]:
        """Use LLM to generate human-readable match reasons (with timeout)"""
        try:
            prompt = ChatPromptTemplate.from_messages([
                ("system", """You are a job matching expert. Analyze the match between a candidate and a job.
Provide 2-3 specific, concise reasons why this is a good match (or not).
Return ONLY a JSON array of strings: ["reason 1", "reason 2", "reason 3"]"""),
                ("user", """Candidate Profile: {cv_profile}

Job Title: {job_title}
Company: {company}
Job Description: {job_description}

Match Scores:
- Semantic Similarity: {semantic_score}
- Skills Match: {skills_score}
- Experience Match: {experience_score}""")
            ])

            chain = self.llm_service.create_chain(prompt)
            result = await self.llm_service.invoke_chain_safe(
                chain,
                {
                    "cv_profile": cv_profile[:500],  # Limit length
                    "job_title": job.title,
                    "company": company_name,
                    "job_description": job.description[:500],
                    "semantic_score": f"{semantic_score:.2f}",
                    "skills_score": f"{skills_score:.2f}",
                    "experience_score": f"{experience_score:.2f}"
                },
                timeout=LLM_REASON_TIMEOUT,
                default=""
            )

            if not result:
                # Fallback to simple reasons
                return self._generate_match_reasons_simple(
                    semantic_score, skills_score, experience_score, job.title
                )

            # Parse JSON response
            result = result.strip()
            if result.startswith("```"):
                lines = result.split("\n")
                result = "\n".join(lines[1:-1]) if len(lines) > 2 else result
                result = result.replace("```json", "").replace("```", "")

            reasons = json.loads(result.strip())
            return reasons if isinstance(reasons, list) else []

        except Exception as e:
            logger.warning(f"Error generating LLM match reasons: {str(e)}")
            # Fallback to simple reasons
            return self._generate_match_reasons_simple(
                semantic_score, skills_score, experience_score, job.title
            )


# Global instance
job_matcher = JobMatcher()
