"""
Email Service - Generates and sends career-related emails.
Includes job match notifications, weekly digests, and follow-ups.
"""

from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional
from langchain_core.prompts import ChatPromptTemplate
import json
import logging

from app.services.langchain_service import langchain_service

logger = logging.getLogger(__name__)


class EmailTemplate:
    """Email template data structure"""
    def __init__(
        self,
        subject: str,
        body_html: str,
        body_text: str,
        template_type: str
    ):
        self.subject = subject
        self.body_html = body_html
        self.body_text = body_text
        self.template_type = template_type


class EmailService:
    """
    Service for generating and managing career-related emails.
    Uses LLM to generate personalized email content.
    """

    # Email generation prompts
    JOB_MATCH_EMAIL_PROMPT = """Generate a personalized email notifying a job seeker about a matching job opportunity.

Candidate Information:
- Name: {candidate_name}
- Current Role: {current_role}
- Key Skills: {skills}

Job Details:
- Title: {job_title}
- Company: {company_name}
- Location: {location}
- Salary Range: {salary_range}
- Match Score: {match_score}%

Match Strengths:
{match_strengths}

Write a warm, professional email that:
1. Greets them by first name
2. Explains why this job is an excellent match for their profile
3. Highlights 2-3 specific reasons they're well-suited
4. Creates urgency without being pushy
5. Includes a clear call-to-action to view the job

Keep it concise (under 200 words). Be encouraging and professional.

Email Subject Line:
Email Body:"""

    WEEKLY_DIGEST_PROMPT = """Generate a weekly job digest email for a job seeker.

Candidate: {candidate_name}
Job Search Status: {search_status}
Preferred Roles: {preferred_roles}

Top Job Matches This Week:
{job_summaries}

Career Tips Section Topic: {tip_topic}

Generate an engaging weekly digest email that:
1. Provides a personalized greeting
2. Summarizes top job matches with brief descriptions
3. Includes one actionable career tip
4. Encourages them to stay active in their search
5. Has a friendly, supportive tone

Keep it scannable with clear sections.

Email Subject Line:
Email Body:"""

    APPLICATION_FOLLOWUP_PROMPT = """Generate a follow-up email template for a job application.

Candidate: {candidate_name}
Job Title: {job_title}
Company: {company_name}
Days Since Applied: {days_since_applied}
Application Status: {status}

Generate a professional follow-up email that:
1. References their previous application
2. Reiterates their interest and fit
3. Asks about next steps politely
4. Maintains professionalism without being pushy

Keep it brief (under 150 words).

Email Subject Line:
Email Body:"""

    OUTREACH_EMAIL_PROMPT = """Generate a recruiter outreach email to a potential candidate.

Recruiter: {recruiter_name}
Company: {company_name}
Company Description: {company_description}

Candidate Profile:
- Name: {candidate_name}
- Current Title: {current_title}
- Key Skills: {skills}
- Experience: {experience_summary}

Job Opportunity:
- Title: {job_title}
- Key Requirements: {requirements}
- Compelling Aspects: {compelling_aspects}

Generate a personalized outreach email that:
1. Shows you've researched their background
2. Connects their experience to the opportunity
3. Highlights what makes this role special
4. Has a clear but low-pressure call to action
5. Feels personal, not like a template

Keep it under 200 words. Be genuine and professional.

Email Subject Line:
Email Body:"""

    def __init__(self):
        self.llm_service = langchain_service

    async def generate_job_match_email(
        self,
        candidate: Dict[str, Any],
        job: Dict[str, Any],
        match: Dict[str, Any]
    ) -> EmailTemplate:
        """Generate a personalized job match notification email"""
        try:
            prompt = ChatPromptTemplate.from_template(self.JOB_MATCH_EMAIL_PROMPT)
            chain = self.llm_service.create_chain(prompt)

            result = await self.llm_service.invoke_chain(chain, {
                "candidate_name": candidate.get("firstName", "there"),
                "current_role": candidate.get("headline", "Professional"),
                "skills": ", ".join(candidate.get("skills", [])[:5]),
                "job_title": job.get("title", "Position"),
                "company_name": job.get("companyName", "Company"),
                "location": job.get("location", "Remote"),
                "salary_range": self._format_salary(job),
                "match_score": match.get("score", 85),
                "match_strengths": "\n".join(f"- {s}" for s in match.get("strengths", ["Great skill match"]))
            })

            # Parse subject and body
            lines = result.strip().split("\n")
            subject = ""
            body_lines = []
            in_body = False

            for line in lines:
                if line.lower().startswith("email subject"):
                    subject = line.split(":", 1)[-1].strip()
                elif line.lower().startswith("email body"):
                    in_body = True
                elif in_body:
                    body_lines.append(line)

            body = "\n".join(body_lines).strip()
            if not subject:
                subject = f"Great match: {job.get('title')} at {job.get('companyName')}"

            return EmailTemplate(
                subject=subject,
                body_html=self._text_to_html(body),
                body_text=body,
                template_type="job_match"
            )

        except Exception as e:
            logger.error(f"Error generating job match email: {e}")
            return self._get_fallback_job_match_email(candidate, job, match)

    async def generate_weekly_digest(
        self,
        candidate: Dict[str, Any],
        jobs: List[Dict[str, Any]],
        preferences: Dict[str, Any]
    ) -> EmailTemplate:
        """Generate a weekly job digest email"""
        try:
            # Format job summaries
            job_summaries = []
            for i, job in enumerate(jobs[:5], 1):
                summary = f"{i}. {job.get('title')} at {job.get('companyName')}"
                if job.get('salary_range'):
                    summary += f" ({job.get('salary_range')})"
                if job.get('score'):
                    summary += f" - {job.get('score')}% match"
                job_summaries.append(summary)

            prompt = ChatPromptTemplate.from_template(self.WEEKLY_DIGEST_PROMPT)
            chain = self.llm_service.create_chain(prompt)

            result = await self.llm_service.invoke_chain(chain, {
                "candidate_name": candidate.get("firstName", "there"),
                "search_status": preferences.get("jobSearchStatus", "Active"),
                "preferred_roles": ", ".join(preferences.get("preferredRoles", ["various roles"])[:3]),
                "job_summaries": "\n".join(job_summaries) if job_summaries else "No new matches this week",
                "tip_topic": self._get_weekly_tip_topic()
            })

            # Parse response
            lines = result.strip().split("\n")
            subject = f"Your Weekly Job Digest - {len(jobs)} New Matches"
            body = result

            for line in lines:
                if line.lower().startswith("email subject"):
                    subject = line.split(":", 1)[-1].strip()
                    break

            return EmailTemplate(
                subject=subject,
                body_html=self._text_to_html(body),
                body_text=body,
                template_type="weekly_digest"
            )

        except Exception as e:
            logger.error(f"Error generating weekly digest: {e}")
            return self._get_fallback_digest_email(candidate, jobs)

    async def generate_application_followup(
        self,
        candidate: Dict[str, Any],
        application: Dict[str, Any]
    ) -> EmailTemplate:
        """Generate an application follow-up email"""
        try:
            days_since = (datetime.utcnow() - datetime.fromisoformat(
                application.get("appliedAt", datetime.utcnow().isoformat())
            )).days

            prompt = ChatPromptTemplate.from_template(self.APPLICATION_FOLLOWUP_PROMPT)
            chain = self.llm_service.create_chain(prompt)

            result = await self.llm_service.invoke_chain(chain, {
                "candidate_name": candidate.get("firstName", "there"),
                "job_title": application.get("jobTitle", "the position"),
                "company_name": application.get("companyName", "your company"),
                "days_since_applied": days_since,
                "status": application.get("status", "submitted")
            })

            # Parse response
            lines = result.strip().split("\n")
            subject = f"Following up: {application.get('jobTitle')} Application"
            body = result

            for line in lines:
                if line.lower().startswith("email subject"):
                    subject = line.split(":", 1)[-1].strip()
                    break

            return EmailTemplate(
                subject=subject,
                body_html=self._text_to_html(body),
                body_text=body,
                template_type="application_followup"
            )

        except Exception as e:
            logger.error(f"Error generating follow-up email: {e}")
            return self._get_fallback_followup_email(candidate, application)

    async def generate_recruiter_outreach(
        self,
        recruiter: Dict[str, Any],
        candidate: Dict[str, Any],
        job: Dict[str, Any],
        company: Dict[str, Any]
    ) -> EmailTemplate:
        """Generate a recruiter outreach email"""
        try:
            prompt = ChatPromptTemplate.from_template(self.OUTREACH_EMAIL_PROMPT)
            chain = self.llm_service.create_chain(prompt)

            result = await self.llm_service.invoke_chain(chain, {
                "recruiter_name": recruiter.get("firstName", "Recruiter"),
                "company_name": company.get("name", "Our Company"),
                "company_description": company.get("description", "A great place to work"),
                "candidate_name": candidate.get("firstName", "there"),
                "current_title": candidate.get("headline", "Professional"),
                "skills": ", ".join(candidate.get("skills", [])[:5]),
                "experience_summary": candidate.get("summary", "Experienced professional"),
                "job_title": job.get("title", "Position"),
                "requirements": job.get("requirements", "Various skills"),
                "compelling_aspects": job.get("benefits", "Great opportunity")
            })

            # Parse response
            lines = result.strip().split("\n")
            subject = f"Exciting opportunity: {job.get('title')} at {company.get('name')}"
            body = result

            for line in lines:
                if line.lower().startswith("email subject"):
                    subject = line.split(":", 1)[-1].strip()
                    break

            return EmailTemplate(
                subject=subject,
                body_html=self._text_to_html(body),
                body_text=body,
                template_type="recruiter_outreach"
            )

        except Exception as e:
            logger.error(f"Error generating outreach email: {e}")
            raise

    def _format_salary(self, job: Dict[str, Any]) -> str:
        """Format salary range for display"""
        min_sal = job.get("salaryMin")
        max_sal = job.get("salaryMax")
        currency = job.get("salaryCurrency", "USD")

        if min_sal and max_sal:
            return f"${min_sal:,} - ${max_sal:,} {currency}"
        elif min_sal:
            return f"From ${min_sal:,} {currency}"
        elif max_sal:
            return f"Up to ${max_sal:,} {currency}"
        return "Competitive salary"

    def _get_weekly_tip_topic(self) -> str:
        """Get a rotating weekly tip topic"""
        topics = [
            "optimizing your LinkedIn profile",
            "preparing for technical interviews",
            "negotiating salary offers",
            "networking effectively",
            "writing compelling cover letters",
            "building your personal brand",
            "managing multiple job applications"
        ]
        week_number = datetime.utcnow().isocalendar()[1]
        return topics[week_number % len(topics)]

    def _text_to_html(self, text: str) -> str:
        """Convert plain text to simple HTML"""
        # Basic conversion - in production use a proper template
        paragraphs = text.split("\n\n")
        html_parts = []
        for p in paragraphs:
            if p.strip():
                # Handle bullet points
                if p.strip().startswith("-") or p.strip().startswith("•"):
                    items = p.strip().split("\n")
                    html_parts.append("<ul>")
                    for item in items:
                        item_text = item.lstrip("-•").strip()
                        if item_text:
                            html_parts.append(f"<li>{item_text}</li>")
                    html_parts.append("</ul>")
                else:
                    html_parts.append(f"<p>{p.replace(chr(10), '<br>')}</p>")
        return "\n".join(html_parts)

    def _get_fallback_job_match_email(
        self,
        candidate: Dict[str, Any],
        job: Dict[str, Any],
        match: Dict[str, Any]
    ) -> EmailTemplate:
        """Fallback email template if LLM fails"""
        subject = f"New job match: {job.get('title')} at {job.get('companyName')}"
        body = f"""Hi {candidate.get('firstName', 'there')},

We found a job that matches your profile!

{job.get('title')} at {job.get('companyName')}
Location: {job.get('location', 'Remote')}
Match Score: {match.get('score', 85)}%

This role aligns well with your skills and experience. Click below to learn more and apply.

Best regards,
Your Career Assistant"""

        return EmailTemplate(
            subject=subject,
            body_html=self._text_to_html(body),
            body_text=body,
            template_type="job_match"
        )

    def _get_fallback_digest_email(
        self,
        candidate: Dict[str, Any],
        jobs: List[Dict[str, Any]]
    ) -> EmailTemplate:
        """Fallback weekly digest template"""
        subject = f"Your Weekly Job Digest - {len(jobs)} Opportunities"
        body = f"""Hi {candidate.get('firstName', 'there')},

Here's your weekly job digest!

We found {len(jobs)} jobs that match your profile this week.

Log in to your dashboard to view all matches and apply.

Keep up the great work!

Best regards,
Your Career Assistant"""

        return EmailTemplate(
            subject=subject,
            body_html=self._text_to_html(body),
            body_text=body,
            template_type="weekly_digest"
        )

    def _get_fallback_followup_email(
        self,
        candidate: Dict[str, Any],
        application: Dict[str, Any]
    ) -> EmailTemplate:
        """Fallback follow-up email template"""
        subject = f"Following up on my application - {application.get('jobTitle')}"
        body = f"""Dear Hiring Manager,

I hope this email finds you well. I recently applied for the {application.get('jobTitle')} position at {application.get('companyName')} and wanted to follow up on my application.

I remain very interested in this opportunity and believe my skills would be a great fit for your team.

I would welcome the chance to discuss how I can contribute to your organization.

Thank you for your consideration.

Best regards,
{candidate.get('firstName', '')} {candidate.get('lastName', '')}"""

        return EmailTemplate(
            subject=subject,
            body_html=self._text_to_html(body),
            body_text=body,
            template_type="application_followup"
        )


# Global instance
email_service = EmailService()
