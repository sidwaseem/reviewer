"""
Cover Letter Service - AI-powered cover letter generation.
Creates tailored cover letters based on CV and job requirements.
"""

from typing import Any, Dict, List, Optional
from langchain_core.prompts import ChatPromptTemplate
import json
import logging

from app.services.langchain_service import langchain_service

logger = logging.getLogger(__name__)


class CoverLetterService:
    """
    Service for generating personalized cover letters.
    Uses LLM to create tailored content based on CV and job requirements.
    """

    COVER_LETTER_PROMPT = """Generate a professional cover letter for a job application.

CANDIDATE INFORMATION:
Name: {candidate_name}
Current Title: {current_title}
Years of Experience: {years_experience}
Key Skills: {skills}
Notable Achievements: {achievements}

PROFESSIONAL SUMMARY:
{summary}

JOB DETAILS:
Title: {job_title}
Company: {company_name}
Industry: {industry}
Key Requirements: {requirements}
Company Values/Culture: {company_culture}

TONE: {tone}

Generate a compelling cover letter that:
1. Opens with an engaging hook that shows enthusiasm for this specific role
2. Highlights 2-3 most relevant achievements that match job requirements
3. Demonstrates understanding of the company and role
4. Shows how the candidate can add value
5. Closes with a strong call to action

Keep it to 3-4 paragraphs, professional but personable.
Do NOT use generic phrases like "I am writing to apply" - be creative.

Cover Letter:"""

    COVER_LETTER_IMPROVE_PROMPT = """Improve this cover letter based on the feedback.

ORIGINAL COVER LETTER:
{original_letter}

FEEDBACK/REQUESTS:
{feedback}

JOB DETAILS:
Title: {job_title}
Company: {company_name}

Improve the cover letter while maintaining its core message. Apply the requested changes.

Improved Cover Letter:"""

    TONE_OPTIONS = {
        "professional": "Professional and formal, suitable for corporate environments",
        "conversational": "Friendly and conversational, while remaining professional",
        "confident": "Bold and confident, highlighting achievements prominently",
        "enthusiastic": "Energetic and passionate about the opportunity",
        "concise": "Brief and to the point, focusing on key qualifications"
    }

    def __init__(self):
        self.llm_service = langchain_service

    async def generate_cover_letter(
        self,
        candidate: Dict[str, Any],
        job: Dict[str, Any],
        company: Optional[Dict[str, Any]] = None,
        tone: str = "professional",
        custom_points: Optional[List[str]] = None
    ) -> Dict[str, Any]:
        """
        Generate a tailored cover letter.

        Args:
            candidate: Candidate information (from CV and profile)
            job: Job details
            company: Company information (optional)
            tone: Writing tone (professional, conversational, confident, etc.)
            custom_points: Specific points to emphasize

        Returns:
            Generated cover letter with metadata
        """
        try:
            # Extract candidate info
            skills = candidate.get("skills", [])
            if isinstance(skills, str):
                skills = [skills]

            achievements = candidate.get("achievements", [])
            if isinstance(achievements, str):
                achievements = [achievements]

            # Build requirements string
            requirements = job.get("requirements", "")
            if isinstance(requirements, list):
                requirements = "\n".join(f"- {r}" for r in requirements)

            prompt = ChatPromptTemplate.from_template(self.COVER_LETTER_PROMPT)
            chain = self.llm_service.create_chain(prompt)

            result = await self.llm_service.invoke_chain(chain, {
                "candidate_name": f"{candidate.get('firstName', '')} {candidate.get('lastName', '')}".strip() or "Candidate",
                "current_title": candidate.get("headline", candidate.get("title", "Professional")),
                "years_experience": candidate.get("yearsExperience", "several"),
                "skills": ", ".join(skills[:8]) if skills else "Various professional skills",
                "achievements": "\n".join(f"- {a}" for a in achievements[:3]) if achievements else "Various professional achievements",
                "summary": candidate.get("summary", "Experienced professional seeking new opportunities"),
                "job_title": job.get("title", "Position"),
                "company_name": company.get("name", job.get("companyName", "Your Company")) if company else job.get("companyName", "the company"),
                "industry": company.get("industry", "the industry") if company else "the industry",
                "requirements": requirements or "As specified in the job posting",
                "company_culture": company.get("culture", company.get("description", "")) if company else "",
                "tone": self.TONE_OPTIONS.get(tone, self.TONE_OPTIONS["professional"])
            })

            # Add custom points if provided
            if custom_points:
                result = await self._incorporate_custom_points(result, custom_points, job)

            return {
                "cover_letter": result.strip(),
                "tone": tone,
                "word_count": len(result.split()),
                "job_title": job.get("title"),
                "company_name": company.get("name") if company else job.get("companyName"),
                "generated_at": "now"
            }

        except Exception as e:
            logger.error(f"Error generating cover letter: {e}")
            return {
                "cover_letter": self._get_fallback_cover_letter(candidate, job),
                "tone": tone,
                "error": str(e)
            }

    async def improve_cover_letter(
        self,
        original_letter: str,
        feedback: str,
        job: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Improve an existing cover letter based on feedback.
        """
        try:
            prompt = ChatPromptTemplate.from_template(self.COVER_LETTER_IMPROVE_PROMPT)
            chain = self.llm_service.create_chain(prompt)

            result = await self.llm_service.invoke_chain(chain, {
                "original_letter": original_letter,
                "feedback": feedback,
                "job_title": job.get("title", "the position"),
                "company_name": job.get("companyName", "the company")
            })

            return {
                "cover_letter": result.strip(),
                "word_count": len(result.split()),
                "improvements_applied": feedback
            }

        except Exception as e:
            logger.error(f"Error improving cover letter: {e}")
            return {
                "cover_letter": original_letter,
                "error": str(e)
            }

    async def analyze_cover_letter(
        self,
        cover_letter: str,
        job: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        Analyze a cover letter and provide improvement suggestions.
        """
        try:
            prompt = ChatPromptTemplate.from_template("""Analyze this cover letter and provide feedback.

COVER LETTER:
{cover_letter}

TARGET JOB (if known):
{job_info}

Provide analysis in JSON format:
{{
  "overall_score": <1-100>,
  "strengths": ["..."],
  "weaknesses": ["..."],
  "suggestions": ["..."],
  "tone_assessment": "...",
  "ats_friendly": true/false,
  "keyword_suggestions": ["..."]
}}

Be specific and actionable in your feedback.""")

            chain = self.llm_service.create_chain(prompt)

            result = await self.llm_service.invoke_chain(chain, {
                "cover_letter": cover_letter,
                "job_info": json.dumps(job) if job else "Not specified"
            })

            # Parse JSON response
            result_clean = result.strip()
            if "```" in result_clean:
                result_clean = result_clean.split("```")[1]
                if result_clean.startswith("json"):
                    result_clean = result_clean[4:]

            return json.loads(result_clean)

        except Exception as e:
            logger.error(f"Error analyzing cover letter: {e}")
            return {
                "overall_score": 70,
                "strengths": ["Letter is provided"],
                "weaknesses": ["Could not complete full analysis"],
                "suggestions": ["Consider having someone review your letter"],
                "error": str(e)
            }

    async def _incorporate_custom_points(
        self,
        letter: str,
        custom_points: List[str],
        job: Dict[str, Any]
    ) -> str:
        """Incorporate custom points into the cover letter"""
        try:
            prompt = ChatPromptTemplate.from_template("""Revise this cover letter to naturally incorporate these additional points.

CURRENT LETTER:
{letter}

POINTS TO INCORPORATE:
{points}

JOB: {job_title}

Seamlessly weave these points into the letter while maintaining flow.

Revised Letter:""")

            chain = self.llm_service.create_chain(prompt)

            result = await self.llm_service.invoke_chain(chain, {
                "letter": letter,
                "points": "\n".join(f"- {p}" for p in custom_points),
                "job_title": job.get("title", "the position")
            })

            return result.strip()

        except Exception as e:
            logger.warning(f"Could not incorporate custom points: {e}")
            return letter

    def _get_fallback_cover_letter(
        self,
        candidate: Dict[str, Any],
        job: Dict[str, Any]
    ) -> str:
        """Generate a basic cover letter without LLM"""
        name = f"{candidate.get('firstName', '')} {candidate.get('lastName', '')}".strip() or "Applicant"
        title = job.get("title", "the position")
        company = job.get("companyName", "your company")

        return f"""Dear Hiring Manager,

I am excited to apply for the {title} position at {company}. With my background in {candidate.get('headline', 'the field')}, I am confident I can contribute meaningfully to your team.

Throughout my career, I have developed strong skills that align well with this role. I am particularly drawn to this opportunity because of my interest in the work {company} is doing.

I would welcome the opportunity to discuss how my experience and skills could benefit your team. Thank you for considering my application.

Best regards,
{name}"""

    def get_available_tones(self) -> Dict[str, str]:
        """Get available tone options"""
        return self.TONE_OPTIONS.copy()


# Global instance
cover_letter_service = CoverLetterService()
