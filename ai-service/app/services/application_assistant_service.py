"""
Application Assistant Service - Comprehensive job application assistance.
Provides company research, hiring manager identification, and application tracking.
"""

from typing import Any, Dict, List, Optional
from langchain_core.prompts import ChatPromptTemplate
from datetime import datetime, timedelta
import json
import logging

from app.services.langchain_service import langchain_service

logger = logging.getLogger(__name__)


class ApplicationAssistantService:
    """
    Service for comprehensive job application assistance.
    Helps with company research, application preparation, and follow-ups.
    """

    COMPANY_RESEARCH_PROMPT = """Research and provide insights about this company for a job application.

COMPANY: {company_name}
INDUSTRY: {industry}
JOB ROLE: {job_role}

Provide comprehensive research including:
1. Company overview and mission
2. Recent news or developments
3. Company culture and values
4. Interview process insights
5. Questions to ask in the interview
6. Potential talking points that align with their values

Format as JSON:
{{
  "overview": "...",
  "mission_values": ["..."],
  "recent_developments": ["..."],
  "culture_insights": "...",
  "interview_tips": ["..."],
  "questions_to_ask": ["..."],
  "talking_points": ["..."],
  "potential_challenges": ["..."]
}}

Note: Provide general insights based on typical companies in this industry if specific info isn't available."""

    APPLICATION_CHECKLIST_PROMPT = """Create a comprehensive application checklist for this job.

JOB TITLE: {job_title}
COMPANY: {company_name}
JOB REQUIREMENTS: {requirements}
APPLICATION DEADLINE: {deadline}

Create a detailed checklist including:
1. Documents to prepare
2. Research to complete
3. Customization steps for application materials
4. Follow-up timeline
5. Interview preparation steps

Format as JSON:
{{
  "documents": [
    {{"item": "...", "status": "pending", "priority": "high|medium|low", "notes": "..."}}
  ],
  "research_tasks": [...],
  "customization_steps": [...],
  "followup_timeline": [
    {{"action": "...", "days_after_apply": ..., "notes": "..."}}
  ],
  "interview_prep": [...]
}}"""

    FOLLOWUP_STRATEGY_PROMPT = """Create a follow-up strategy for this job application.

JOB: {job_title} at {company_name}
APPLIED ON: {applied_date}
CURRENT STATUS: {status}
DAYS SINCE APPLICATION: {days_elapsed}
PREVIOUS FOLLOWUPS: {followup_history}

Create a strategic follow-up plan:
1. Recommended timing for next follow-up
2. Communication channel to use
3. Message template
4. What to do if no response
5. Signs to look for (positive/negative)

Be professional and not pushy.

Strategy:"""

    APPLICATION_TRACKER_INSIGHTS_PROMPT = """Analyze this application history and provide insights.

APPLICATIONS:
{applications_json}

Provide analysis including:
1. Success rate by company type
2. Common rejection patterns
3. Strongest application types
4. Recommendations for improvement
5. Jobs to prioritize

Format as JSON:
{{
  "total_applications": ...,
  "response_rate": ...,
  "interview_rate": ...,
  "insights": ["..."],
  "patterns": {{
    "successful": ["..."],
    "unsuccessful": ["..."]
  }},
  "recommendations": ["..."],
  "priority_actions": ["..."]
}}"""

    def __init__(self):
        self.llm_service = langchain_service

    async def research_company(
        self,
        company_name: str,
        industry: Optional[str] = None,
        job_role: Optional[str] = None
    ) -> Dict[str, Any]:
        """Research a company for job application preparation"""
        try:
            prompt = ChatPromptTemplate.from_template(self.COMPANY_RESEARCH_PROMPT)
            chain = self.llm_service.create_chain(prompt)

            result = await self.llm_service.invoke_chain(chain, {
                "company_name": company_name,
                "industry": industry or "Technology",
                "job_role": job_role or "the position"
            })

            # Parse JSON response
            result_clean = result.strip()
            if "```" in result_clean:
                result_clean = result_clean.split("```")[1]
                if result_clean.startswith("json"):
                    result_clean = result_clean[4:]

            research = json.loads(result_clean)
            research["company_name"] = company_name
            research["researched_at"] = datetime.utcnow().isoformat()

            return research

        except Exception as e:
            logger.error(f"Error researching company: {e}")
            return {
                "company_name": company_name,
                "overview": f"Research {company_name} on their website and LinkedIn for the latest information.",
                "interview_tips": [
                    "Research the company thoroughly before interview",
                    "Prepare questions about the role and team",
                    "Review the job description carefully"
                ],
                "questions_to_ask": [
                    "What does success look like in this role?",
                    "Can you tell me about the team I'd be working with?",
                    "What are the biggest challenges facing the team?"
                ],
                "error": str(e)
            }

    async def create_application_checklist(
        self,
        job_title: str,
        company_name: str,
        requirements: Optional[str] = None,
        deadline: Optional[str] = None
    ) -> Dict[str, Any]:
        """Create a comprehensive application checklist"""
        try:
            prompt = ChatPromptTemplate.from_template(self.APPLICATION_CHECKLIST_PROMPT)
            chain = self.llm_service.create_chain(prompt)

            result = await self.llm_service.invoke_chain(chain, {
                "job_title": job_title,
                "company_name": company_name,
                "requirements": requirements or "As specified in job posting",
                "deadline": deadline or "Not specified"
            })

            # Parse JSON response
            result_clean = result.strip()
            if "```" in result_clean:
                result_clean = result_clean.split("```")[1]
                if result_clean.startswith("json"):
                    result_clean = result_clean[4:]

            checklist = json.loads(result_clean)
            checklist["job_title"] = job_title
            checklist["company_name"] = company_name
            checklist["created_at"] = datetime.utcnow().isoformat()

            return checklist

        except Exception as e:
            logger.error(f"Error creating checklist: {e}")
            return self._get_default_checklist(job_title, company_name)

    async def get_followup_strategy(
        self,
        job_title: str,
        company_name: str,
        applied_date: str,
        status: str = "submitted",
        followup_history: Optional[List[str]] = None
    ) -> Dict[str, Any]:
        """Get a follow-up strategy for an application"""
        try:
            applied_dt = datetime.fromisoformat(applied_date.replace("Z", "+00:00"))
            days_elapsed = (datetime.utcnow() - applied_dt.replace(tzinfo=None)).days

            prompt = ChatPromptTemplate.from_template(self.FOLLOWUP_STRATEGY_PROMPT)
            chain = self.llm_service.create_chain(prompt)

            result = await self.llm_service.invoke_chain(chain, {
                "job_title": job_title,
                "company_name": company_name,
                "applied_date": applied_date,
                "status": status,
                "days_elapsed": days_elapsed,
                "followup_history": json.dumps(followup_history) if followup_history else "None"
            })

            return {
                "strategy": result.strip(),
                "days_since_applied": days_elapsed,
                "recommended_followup_date": (
                    datetime.utcnow() + timedelta(days=7 if days_elapsed < 7 else 3)
                ).isoformat()
            }

        except Exception as e:
            logger.error(f"Error getting follow-up strategy: {e}")
            return {
                "strategy": "Wait 1-2 weeks after applying, then send a brief, professional follow-up email expressing continued interest.",
                "error": str(e)
            }

    async def analyze_applications(
        self,
        applications: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """Analyze application history and provide insights"""
        try:
            if not applications:
                return {
                    "total_applications": 0,
                    "insights": ["Start applying to jobs to track your progress"],
                    "recommendations": ["Focus on roles that match your skills"]
                }

            prompt = ChatPromptTemplate.from_template(self.APPLICATION_TRACKER_INSIGHTS_PROMPT)
            chain = self.llm_service.create_chain(prompt)

            result = await self.llm_service.invoke_chain(chain, {
                "applications_json": json.dumps(applications[:20], indent=2)  # Limit to recent 20
            })

            # Parse JSON response
            result_clean = result.strip()
            if "```" in result_clean:
                result_clean = result_clean.split("```")[1]
                if result_clean.startswith("json"):
                    result_clean = result_clean[4:]

            return json.loads(result_clean)

        except Exception as e:
            logger.error(f"Error analyzing applications: {e}")
            return self._get_basic_analysis(applications)

    async def generate_thank_you_note(
        self,
        interviewer_name: str,
        job_title: str,
        company_name: str,
        interview_highlights: Optional[List[str]] = None,
        tone: str = "professional"
    ) -> str:
        """Generate a thank you note after an interview"""
        try:
            prompt = ChatPromptTemplate.from_template("""Generate a thank you email after a job interview.

INTERVIEWER: {interviewer_name}
JOB: {job_title}
COMPANY: {company_name}
INTERVIEW HIGHLIGHTS: {highlights}
TONE: {tone}

Write a sincere, professional thank you note that:
1. Thanks them for their time
2. References something specific from the conversation
3. Reiterates interest in the role
4. Mentions something you forgot or want to emphasize
5. Has a clear closing

Keep it under 150 words. Be genuine, not generic.

Thank You Note:""")

            chain = self.llm_service.create_chain(prompt)

            result = await self.llm_service.invoke_chain(chain, {
                "interviewer_name": interviewer_name,
                "job_title": job_title,
                "company_name": company_name,
                "highlights": ", ".join(interview_highlights) if interview_highlights else "our conversation about the role",
                "tone": tone
            })

            return result.strip()

        except Exception as e:
            logger.error(f"Error generating thank you note: {e}")
            return f"""Dear {interviewer_name},

Thank you for taking the time to speak with me about the {job_title} position at {company_name}. I enjoyed learning more about the role and your team.

Our conversation reinforced my enthusiasm for this opportunity. I'm confident that my skills would allow me to contribute meaningfully to your team.

Please don't hesitate to reach out if you need any additional information. I look forward to hearing from you.

Best regards"""

    async def prepare_interview_talking_points(
        self,
        job_title: str,
        company_name: str,
        candidate_background: Dict[str, Any],
        job_requirements: Optional[str] = None
    ) -> Dict[str, Any]:
        """Prepare talking points for an interview"""
        try:
            prompt = ChatPromptTemplate.from_template("""Prepare interview talking points.

JOB: {job_title} at {company_name}
REQUIREMENTS: {requirements}

CANDIDATE BACKGROUND:
- Skills: {skills}
- Experience: {experience}
- Achievements: {achievements}

Create personalized talking points:
1. "Tell me about yourself" response outline
2. Key achievements to highlight
3. How to address potential gaps
4. Questions to ask
5. Closing statement

Format as JSON:
{{
  "intro_outline": ["point1", "point2", ...],
  "key_achievements": [{{"achievement": "...", "relevance": "..."}}],
  "addressing_gaps": [{{"gap": "...", "response": "..."}}],
  "questions_to_ask": ["..."],
  "closing_statement": "..."
}}""")

            chain = self.llm_service.create_chain(prompt)

            result = await self.llm_service.invoke_chain(chain, {
                "job_title": job_title,
                "company_name": company_name,
                "requirements": job_requirements or "As specified",
                "skills": ", ".join(candidate_background.get("skills", [])[:5]),
                "experience": candidate_background.get("summary", "Various professional experience"),
                "achievements": ", ".join(candidate_background.get("achievements", [])[:3])
            })

            # Parse JSON response
            result_clean = result.strip()
            if "```" in result_clean:
                result_clean = result_clean.split("```")[1]
                if result_clean.startswith("json"):
                    result_clean = result_clean[4:]

            return json.loads(result_clean)

        except Exception as e:
            logger.error(f"Error preparing talking points: {e}")
            return {
                "intro_outline": [
                    "Start with current role",
                    "Highlight relevant experience",
                    "Connect to this opportunity"
                ],
                "questions_to_ask": [
                    "What does success look like in this role?",
                    "What are the team's current priorities?"
                ]
            }

    def _get_default_checklist(
        self,
        job_title: str,
        company_name: str
    ) -> Dict[str, Any]:
        """Get a default application checklist"""
        return {
            "job_title": job_title,
            "company_name": company_name,
            "documents": [
                {"item": "Updated resume/CV", "status": "pending", "priority": "high"},
                {"item": "Cover letter", "status": "pending", "priority": "high"},
                {"item": "Portfolio/work samples", "status": "pending", "priority": "medium"},
                {"item": "References list", "status": "pending", "priority": "medium"}
            ],
            "research_tasks": [
                {"item": "Research company website", "status": "pending"},
                {"item": "Check company LinkedIn", "status": "pending"},
                {"item": "Read recent news articles", "status": "pending"}
            ],
            "customization_steps": [
                {"item": "Tailor resume to job requirements", "status": "pending"},
                {"item": "Customize cover letter", "status": "pending"}
            ],
            "followup_timeline": [
                {"action": "Submit application", "days_after_apply": 0},
                {"action": "Follow up if no response", "days_after_apply": 10},
                {"action": "Second follow up", "days_after_apply": 21}
            ]
        }

    def _get_basic_analysis(self, applications: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Get basic application analysis without LLM"""
        total = len(applications)
        interviews = sum(1 for a in applications if a.get("status") in ["INTERVIEW", "OFFER"])
        responses = sum(1 for a in applications if a.get("status") != "SUBMITTED")

        return {
            "total_applications": total,
            "response_rate": round(responses / total * 100, 1) if total else 0,
            "interview_rate": round(interviews / total * 100, 1) if total else 0,
            "insights": [
                f"You've applied to {total} positions",
                f"Your response rate is {round(responses / total * 100, 1) if total else 0}%"
            ],
            "recommendations": [
                "Continue applying consistently",
                "Follow up on applications after 1-2 weeks",
                "Tailor each application to the specific role"
            ]
        }


# Global instance
application_assistant_service = ApplicationAssistantService()
