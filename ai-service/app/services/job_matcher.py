from app.utils.embeddings import embeddings_service
from app.services.langchain_service import langchain_service
from app.schemas.cv_schemas import Skills, ProfessionalInfo
from app.db.models import Job
from langchain_core.prompts import ChatPromptTemplate
from typing import List, Dict, Tuple
import json
import logging

logger = logging.getLogger(__name__)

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
        top_n: int = 10
    ) -> List[Dict]:
        """
        Match CV against job listings
        Returns list of matches with scores and explanations
        """
        if not jobs:
            return []
        
        # Create CV profile text for semantic matching
        cv_profile = self._create_cv_profile(cv_summary, skills, professional_info)
        cv_embedding = self.embeddings_service.generate_embedding(cv_profile)
        
        # Calculate matches for each job
        matches = []
        for job in jobs:
            match_score, breakdown, reasons = await self._calculate_job_match(
                cv_profile, cv_embedding, skills, professional_info, job
            )
            
            if match_score >= 0.3:  # Minimum threshold
                matches.append({
                    "job_id": job.id,
                    "job_title": job.title,
                    "company": job.company,
                    "location": job.location,
                    "match_score": match_score,
                    "match_breakdown": breakdown,
                    "match_reasons": reasons
                })
        
        # Sort by match score and return top N
        matches.sort(key=lambda x: x["match_score"], reverse=True)
        return matches[:top_n]
    
    async def _calculate_job_match(
        self,
        cv_profile: str,
        cv_embedding: List[float],
        skills: Skills,
        professional_info: ProfessionalInfo,
        job: Job
    ) -> Tuple[float, Dict[str, float], List[str]]:
        """
        Calculate comprehensive match score for a single job
        Returns: (overall_score, breakdown, reasons)
        """
        # 1. Semantic similarity (40% weight)
        semantic_score = 0.0
        if job.embedding:
            job_embedding = job.embedding if isinstance(job.embedding, list) else json.loads(job.embedding)
            semantic_score = self.embeddings_service.calculate_cosine_similarity(
                cv_embedding, job_embedding
            )
            # Normalize from [-1, 1] to [0, 1]
            semantic_score = (semantic_score + 1) / 2
        else:
            # Generate embedding if not exists
            job_text = f"{job.title} {job.description}"
            job_embedding = self.embeddings_service.generate_embedding(job_text)
            semantic_score = self.embeddings_service.calculate_cosine_similarity(
                cv_embedding, job_embedding
            )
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
        
        # Generate match reasons using LLM
        reasons = await self._generate_match_reasons(
            cv_profile, job, semantic_score, skills_score, experience_score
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
        
        # Extract required skills from job
        job_skills_set = set()
        if job.requirements and isinstance(job.requirements, dict):
            required_skills = job.requirements.get("skills", [])
            job_skills_set = set([s.lower() for s in required_skills])
        
        # Also extract skills from job description (simple keyword matching)
        job_text = f"{job.title} {job.description}".lower()
        for skill in cv_skills_set:
            if skill in job_text:
                job_skills_set.add(skill)
        
        if not job_skills_set:
            return 0.5  # Neutral score if no specific skills mentioned
        
        # Calculate Jaccard similarity
        intersection = cv_skills_set.intersection(job_skills_set)
        union = cv_skills_set.union(job_skills_set)
        
        return len(intersection) / len(union) if union else 0.0
    
    def _calculate_experience_match(
        self,
        professional_info: ProfessionalInfo,
        job: Job
    ) -> float:
        """Calculate experience level match"""
        num_positions = len(professional_info.work_experience)
        
        # Extract required experience from job
        required_years = 0
        if job.requirements and isinstance(job.requirements, dict):
            required_years = job.requirements.get("experience_years", 0)
        
        # Estimate years of experience (rough approximation)
        estimated_years = num_positions * 2  # Assume ~2 years per position
        
        if required_years == 0:
            return 0.7  # Neutral-positive score
        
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
    
    async def _generate_match_reasons(
        self,
        cv_profile: str,
        job: Job,
        semantic_score: float,
        skills_score: float,
        experience_score: float
    ) -> List[str]:
        """Use LLM to generate human-readable match reasons"""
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
            result = await self.llm_service.invoke_chain(chain, {
                "cv_profile": cv_profile[:500],  # Limit length
                "job_title": job.title,
                "company": job.company,
                "job_description": job.description[:500],
                "semantic_score": f"{semantic_score:.2f}",
                "skills_score": f"{skills_score:.2f}",
                "experience_score": f"{experience_score:.2f}"
            })
            
            # Parse JSON response
            result = result.strip()
            if result.startswith("```"):
                lines = result.split("\n")
                result = "\n".join(lines[1:-1]) if len(lines) > 2 else result
                result = result.replace("```json", "").replace("```", "")
            
            reasons = json.loads(result.strip())
            return reasons if isinstance(reasons, list) else []
        except Exception as e:
            logger.error(f"Error generating match reasons: {str(e)}")
            # Fallback reasons
            return [
                f"Semantic similarity score: {semantic_score:.0%}",
                f"Skills match: {skills_score:.0%}",
                f"Experience alignment: {experience_score:.0%}"
            ]

# Global instance
job_matcher = JobMatcher()
