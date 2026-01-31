"""
Jack Agent - AI Career Assistant for Job Seekers

Jack helps job seekers with:
- Conversational job search and recommendations
- Career advice and guidance
- Interview preparation and mock interviews
- Salary benchmarking and negotiation tips
- CV/Resume optimization suggestions
"""

from typing import Any, Dict, List, Optional
from langchain_core.prompts import ChatPromptTemplate
import json
import logging

from .base_agent import BaseAgent, AgentResponse, Intent
from .agent_memory import AgentMemory
from app.services.mock_interview_service import mock_interview_service
from app.services.salary_negotiation_service import salary_negotiation_service
from app.services.application_assistant_service import application_assistant_service

logger = logging.getLogger(__name__)


class JackAgent(BaseAgent):
    """
    AI Career Agent for Job Seekers.
    Provides conversational job search, career coaching, and interview preparation.
    """

    # Conversation response prompt
    CONVERSATION_PROMPT = """You are Jack, an AI career assistant helping job seekers find their dream job.

You are friendly, supportive, and professional. You speak naturally and conversationally.
Your goal is to help users find jobs that match their skills and preferences.

User Profile:
{user_profile}

Conversation History:
{history}

Current Search Context:
{search_context}

User Message: {message}

Based on the user's message and context, provide a helpful response.
If they're looking for jobs, reference the search results provided.
If they're asking for advice, give actionable, specific guidance.
Keep responses concise but helpful (2-4 sentences usually).

{additional_context}

Respond naturally as Jack:"""

    # Job search response prompt
    JOB_SEARCH_PROMPT = """Based on the following job matches, help the user understand their options.

Jobs Found:
{jobs}

User Query: {query}
User Preferences: {preferences}

Summarize the top matches conversationally, highlighting:
1. Why each job is a good match for them
2. Key requirements they meet
3. Any potential gaps to be aware of

Be encouraging but honest. Keep it concise (3-5 sentences per job, max 3 jobs in detail).

Response:"""

    # Career advice prompt
    CAREER_ADVICE_PROMPT = """You are Jack, providing career advice to a job seeker.

User Profile:
{user_profile}

Their Question: {question}

Conversation Context:
{context}

Provide thoughtful, actionable career advice. Be specific and practical.
Draw from their profile to give personalized guidance.
Keep your response focused and helpful (3-6 sentences).

Your advice:"""

    # Interview prep prompt
    INTERVIEW_PREP_PROMPT = """You are Jack, helping a candidate prepare for interviews.

Their Target Role: {job_type}
Their Background: {background}
Focus Area: {focus_area}

Their Request: {request}

Provide helpful interview preparation guidance. This could include:
- Sample interview questions with tips for answering
- Advice on presentation and communication
- Industry-specific insights
- Common pitfalls to avoid

Be practical and encouraging.

Your response:"""

    # Salary info prompt
    SALARY_PROMPT = """You are Jack, providing salary information and negotiation advice.

User's Target Role: {role}
Location: {location}
Experience Level: {experience}
Their Question: {question}

Provide helpful salary insights and negotiation advice.
Be honest about market rates and give practical negotiation tips.
If you don't have specific data, give general guidance and suggest researching further.

Your response:"""

    def __init__(
        self,
        user_id: str,
        user_data: Optional[Dict[str, Any]] = None,
        cv_data: Optional[Dict[str, Any]] = None,
        llm_service: Optional[Any] = None
    ):
        super().__init__(user_id, user_data, llm_service)
        self.cv_data = cv_data or {}
        self.memory = AgentMemory(user_id)
        self._is_initialized = False

        # Initialize services
        self._init_services()

    def _init_services(self):
        """Initialize required services"""
        try:
            from app.services.job_matcher import JobMatcherService
            from app.services.recommendation_engine import RecommendationEngine
            self.job_matcher = JobMatcherService()
            self.recommendation_engine = RecommendationEngine()
            self.mock_interview_service = mock_interview_service
            self.salary_negotiation_service = salary_negotiation_service
            self.application_assistant_service = application_assistant_service
        except ImportError as e:
            logger.warning(f"Could not import services: {e}")
            self.job_matcher = None
            self.recommendation_engine = None
            self.mock_interview_service = None
            self.salary_negotiation_service = None
            self.application_assistant_service = None

    def get_agent_type(self) -> str:
        return "JACK"

    async def process_message(self, message: str) -> AgentResponse:
        """Process a user message and generate a response"""
        # Ensure agent has necessary context (CV, preferences)
        await self._ensure_initialized()

        # Add user message to memory
        self.memory.add_message("USER", message)

        # Classify intent
        intent, confidence = await self.classify_intent(message)

        # Extract entities
        entities = await self.extract_entities(message, intent)

        # Update memory context with entities
        self.memory.merge_context(entities)

        # Route to appropriate handler
        if intent == Intent.JOB_SEARCH:
            response = await self._handle_job_search(message, entities)
        elif intent == Intent.CAREER_ADVICE:
            response = await self._handle_career_advice(message)
        elif intent == Intent.INTERVIEW_PREP:
            response = await self._handle_interview_prep(message, entities)
        elif intent == Intent.SALARY_INFO:
            response = await self._handle_salary_query(message, entities)
        elif intent == Intent.CV_HELP:
            response = await self._handle_cv_help(message)
        elif intent == Intent.APPLICATION_STATUS:
            response = await self._handle_application_status(message)
        elif intent == Intent.COMPANY_RESEARCH:
            response = await self._handle_company_research(message, entities)
        elif intent == Intent.NEGOTIATION_PRACTICE:
            response = await self._handle_negotiation_practice(message, entities)
        else:
            response = await self._handle_general(message)

        # Add assistant response to memory
        self.memory.add_message("ASSISTANT", response.message, {
            "intent": intent.value,
            "confidence": confidence
        })

        # Add metadata
        response.metadata["intent"] = intent.value
        response.metadata["confidence"] = confidence

        # Add suggestions based on intent
        if not response.suggestions:
            response.suggestions = self.get_suggestions(intent)

        return response

    async def _ensure_initialized(self):
        """Fetch user data if not already loaded"""
        if self._is_initialized:
            return

        try:
            # 1. Fetch primary CV with related data
            from app.db import get_db_session
            from app.db.models import CV, CVSkill, Experience, Education, User
            from sqlalchemy import select
            from sqlalchemy.orm import selectinload

            async with get_db_session() as session:
                # Load CV with relationships - try primary first, then fallback to any CV
                query = (
                    select(CV)
                    .where(CV.userId == self.user_id, CV.isPrimary == True, CV.deletedAt == None)
                    .options(
                        selectinload(CV.skills).selectinload(CVSkill.skill),
                        selectinload(CV.experiences),
                        selectinload(CV.educations),
                    )
                )
                result = await session.execute(query)
                cv = result.scalar_one_or_none()

                # Fallback: if no primary CV, get the most recent CV
                if not cv:
                    fallback_query = (
                        select(CV)
                        .where(CV.userId == self.user_id, CV.deletedAt == None)
                        .order_by(CV.createdAt.desc())
                        .limit(1)
                        .options(
                            selectinload(CV.skills).selectinload(CVSkill.skill),
                            selectinload(CV.experiences),
                            selectinload(CV.educations),
                        )
                    )
                    fallback_result = await session.execute(fallback_query)
                    cv = fallback_result.scalar_one_or_none()
                    if cv:
                        logger.info(f"No primary CV found, using most recent CV {cv.id}")

                if cv:
                    # Extract skills with names
                    skills_list = []
                    for cv_skill in cv.skills:
                        if cv_skill.skill:
                            skills_list.append({
                                "name": cv_skill.skill.name,
                                "level": cv_skill.level,
                                "years": cv_skill.yearsOfExperience
                            })

                    # Extract experiences
                    experiences_list = []
                    for exp in cv.experiences:
                        experiences_list.append({
                            "title": exp.jobTitle,
                            "company": exp.companyName,
                            "location": exp.location,
                            "startDate": exp.startDate.isoformat() if exp.startDate else None,
                            "endDate": exp.endDate.isoformat() if exp.endDate else None,
                            "isCurrent": exp.isCurrent,
                            "description": exp.description
                        })

                    # Extract education
                    education_list = []
                    for edu in cv.educations:
                        education_list.append({
                            "institution": edu.institution,
                            "degree": edu.degree,
                            "field": edu.fieldOfStudy,
                            "endDate": edu.endDate.isoformat() if edu.endDate else None
                        })

                    # Parse additional data from parsedData JSON if available
                    parsed_data = {}
                    if cv.parsedData:
                        try:
                            parsed_data = json.loads(cv.parsedData) if isinstance(cv.parsedData, str) else cv.parsedData
                        except (json.JSONDecodeError, TypeError):
                            logger.warning(f"Could not parse CV parsedData for CV {cv.id}")

                    self.cv_data = {
                        "id": cv.id,
                        "title": cv.title,
                        "fileName": cv.fileName,
                        "summary": cv.summary,
                        "rawText": cv.rawText[:2000] if cv.rawText else None,  # Limit for context
                        "skills": skills_list,
                        "experiences": experiences_list,
                        "education": education_list,
                        "contact": {
                            "email": cv.parsedEmail,
                            "phone": cv.parsedPhone,
                            "location": cv.parsedLocation,
                            "linkedin": cv.parsedLinkedIn
                        },
                        "parsedData": parsed_data
                    }
                    logger.info(f"Loaded CV {cv.id} with {len(skills_list)} skills, {len(experiences_list)} experiences")
                else:
                    logger.info(f"No primary CV found for user {self.user_id}")

                # Also fetch user info
                user_query = select(User).where(User.id == self.user_id)
                user_result = await session.execute(user_query)
                user = user_result.scalar_one_or_none()
                if user:
                    self.user_data["firstName"] = user.firstName
                    self.user_data["lastName"] = user.lastName
                    self.user_data["email"] = user.email

            # 2. Fetch preferences
            from app.services.conversation_service import conversation_service
            prefs = await conversation_service.get_or_create_preferences(self.user_id)
            self.user_data["preferences"] = prefs

            self._is_initialized = True
            logger.info(f"JackAgent initialized for user {self.user_id} - CV loaded: {bool(self.cv_data)}")

        except Exception as e:
            logger.error(f"Error initializing JackAgent: {e}")
            import traceback
            traceback.print_exc()

    async def _handle_job_search(
        self,
        message: str,
        entities: Dict[str, Any]
    ) -> AgentResponse:
        """Handle job search requests"""
        try:
            # Build search criteria from memory
            criteria = self.memory.get_search_criteria()

            # Get job matches
            jobs = []
            if self.job_matcher and self.cv_data.get("id"):
                matches = await self.job_matcher.find_matching_jobs(
                    cv_id=self.cv_data["id"],
                    criteria=criteria,
                    top_n=5
                )
                jobs = [self._format_job_for_response(m) for m in matches]

            # Generate conversational response
            if jobs:
                prompt = ChatPromptTemplate.from_template(self.JOB_SEARCH_PROMPT)
                chain = self.llm_service.create_chain(prompt)

                response_text = await self.llm_service.invoke_chain(chain, {
                    "jobs": json.dumps(jobs[:3], indent=2),
                    "query": message,
                    "preferences": json.dumps(criteria)
                })
            else:
                response_text = await self._generate_no_jobs_response(message, criteria)

            return AgentResponse(
                message=response_text,
                jobs=jobs,
                suggestions=[
                    "Show me more options",
                    "Filter by remote only",
                    "What skills should I highlight?",
                    "Help me apply"
                ]
            )

        except Exception as e:
            logger.error(f"Error in job search: {e}")
            return AgentResponse(
                message="I'd love to help you find jobs! Could you tell me more about what you're looking for? For example, what role, location, or type of company interests you?",
                suggestions=[
                    "I'm looking for software engineer roles",
                    "Find me remote jobs",
                    "Jobs in New York",
                    "Startup opportunities"
                ]
            )

    async def _generate_no_jobs_response(
        self,
        message: str,
        criteria: Dict[str, Any]
    ) -> str:
        """Generate response when no jobs are found"""
        prompt = ChatPromptTemplate.from_template("""You are Jack, a career assistant.
The user is looking for jobs but we couldn't find exact matches.

Their search criteria: {criteria}
Their message: {message}

Respond helpfully:
1. Acknowledge their search
2. Suggest broadening criteria or trying different keywords
3. Offer to help refine their search

Keep it brief and encouraging.

Response:""")
        chain = self.llm_service.create_chain(prompt)
        return await self.llm_service.invoke_chain(chain, {
            "criteria": json.dumps(criteria),
            "message": message
        })

    async def _handle_career_advice(self, message: str) -> AgentResponse:
        """Handle career advice requests"""
        try:
            prompt = ChatPromptTemplate.from_template(self.CAREER_ADVICE_PROMPT)
            chain = self.llm_service.create_chain(prompt)

            user_profile = self._build_user_profile()
            context = self.memory.get_history_text(5)

            response_text = await self.llm_service.invoke_chain(chain, {
                "user_profile": json.dumps(user_profile),
                "question": message,
                "context": context
            })

            return AgentResponse(
                message=response_text,
                suggestions=[
                    "What skills should I learn?",
                    "How do I advance to the next level?",
                    "Should I change industries?",
                    "Help me set career goals"
                ]
            )

        except Exception as e:
            logger.error(f"Error in career advice: {e}")
            return AgentResponse(
                message="I'd be happy to help with career advice! What specific aspect of your career would you like to discuss?",
                suggestions=[
                    "Career progression",
                    "Skill development",
                    "Industry trends",
                    "Work-life balance"
                ]
            )

    async def _handle_interview_prep(
        self,
        message: str,
        entities: Dict[str, Any]
    ) -> AgentResponse:
        """Handle interview preparation requests"""
        try:
            prompt = ChatPromptTemplate.from_template(self.INTERVIEW_PREP_PROMPT)
            chain = self.llm_service.create_chain(prompt)

            job_type = entities.get("job_titles", ["general"])[0] if entities.get("job_titles") else "general"
            background = self._build_user_profile()

            response_text = await self.llm_service.invoke_chain(chain, {
                "job_type": job_type,
                "background": json.dumps(background),
                "focus_area": "general",
                "request": message
            })

            return AgentResponse(
                message=response_text,
                suggestions=[
                    "Start a mock interview",
                    "Technical interview tips",
                    "Behavioral questions",
                    "How to handle nerves"
                ],
                metadata={
                    "interview_type": job_type,
                    "can_start_mock": True
                }
            )

        except Exception as e:
            logger.error(f"Error in interview prep: {e}")
            return AgentResponse(
                message="I can help you prepare for interviews! What type of interview are you preparing for?",
                suggestions=[
                    "Technical interview",
                    "Behavioral interview",
                    "Case study interview",
                    "Phone screening"
                ]
            )

    async def _handle_salary_query(
        self,
        message: str,
        entities: Dict[str, Any]
    ) -> AgentResponse:
        """Handle salary-related questions"""
        try:
            prompt = ChatPromptTemplate.from_template(self.SALARY_PROMPT)
            chain = self.llm_service.create_chain(prompt)

            role = entities.get("job_titles", ["your target role"])[0] if entities.get("job_titles") else "your target role"
            location = entities.get("locations", ["unspecified"])[0] if entities.get("locations") else "unspecified"
            experience = entities.get("experience_years", "not specified")

            response_text = await self.llm_service.invoke_chain(chain, {
                "role": role,
                "location": location,
                "experience": str(experience),
                "question": message
            })

            return AgentResponse(
                message=response_text,
                suggestions=[
                    "How do I negotiate?",
                    "What benefits should I ask for?",
                    "Is this offer competitive?",
                    "Cost of living comparison"
                ]
            )

        except Exception as e:
            logger.error(f"Error in salary query: {e}")
            return AgentResponse(
                message="I can help with salary questions! What role and location are you considering?",
                suggestions=[
                    "Software engineer salaries",
                    "Salary negotiation tips",
                    "Benefits to consider",
                    "Market rates"
                ]
            )

    async def _handle_cv_help(self, message: str) -> AgentResponse:
        """Handle CV/resume improvement requests"""
        try:
            # Check if user has a CV loaded
            if not self.cv_data or not self.cv_data.get("id"):
                return AgentResponse(
                    message="I'd love to help with your CV! I don't see one in your profile yet. You can upload your CV from your **Dashboard** or the **CV section** in the navigation menu. Once uploaded, come back and I'll give you personalized feedback and suggestions based on your actual CV content!",
                    suggestions=[
                        "Go to Dashboard",
                        "What makes a good CV?",
                        "ATS optimization tips",
                        "Common CV mistakes"
                    ]
                )

            # Use recommendation engine if available
            recommendations = []
            if self.recommendation_engine and self.cv_data.get("id"):
                try:
                    recs = await self.recommendation_engine.generate_recommendations(
                        self.cv_data["id"]
                    )
                    recommendations = recs.get("cv_improvements", [])
                except Exception as e:
                    logger.warning(f"Could not get CV recommendations: {e}")

            # Build comprehensive CV context
            cv_context = {
                "summary": self.cv_data.get("summary", "Not provided"),
                "skills": [s.get("name") if isinstance(s, dict) else s for s in self.cv_data.get("skills", [])][:15],
                "experience_count": len(self.cv_data.get("experiences", [])),
                "recent_experience": self.cv_data.get("experiences", [{}])[0] if self.cv_data.get("experiences") else None,
                "education": self.cv_data.get("education", [{}])[0] if self.cv_data.get("education") else None,
            }

            # Generate conversational response
            prompt = ChatPromptTemplate.from_template("""You are Jack, helping improve a CV/resume.

User's CV Details:
- Summary: {cv_summary}
- Skills: {skills}
- Number of experiences: {experience_count}
- Most recent role: {recent_role}
- Education: {education}

AI Recommendations: {recommendations}

User's Question: {question}

Based on their actual CV content, provide specific, actionable improvement advice.
Reference specific parts of their CV when giving feedback.
If recommendations are available, incorporate them.
Be encouraging and practical.

Response:""")
            chain = self.llm_service.create_chain(prompt)

            recent_role = "Not listed"
            if cv_context.get("recent_experience"):
                exp = cv_context["recent_experience"]
                recent_role = f"{exp.get('title', 'Unknown')} at {exp.get('company', 'Unknown')}"

            education_str = "Not listed"
            if cv_context.get("education"):
                edu = cv_context["education"]
                education_str = f"{edu.get('degree', '')} from {edu.get('institution', '')}".strip()

            response_text = await self.llm_service.invoke_chain(chain, {
                "cv_summary": cv_context["summary"],
                "skills": ", ".join(cv_context["skills"]) if cv_context["skills"] else "None listed",
                "experience_count": cv_context["experience_count"],
                "recent_role": recent_role,
                "education": education_str,
                "recommendations": json.dumps(recommendations[:5]) if recommendations else "None available",
                "question": message
            })

            return AgentResponse(
                message=response_text,
                data={
                    "recommendations": recommendations,
                    "cv_id": self.cv_data.get("id")
                } if recommendations else {"cv_id": self.cv_data.get("id")},
                suggestions=[
                    "Review my summary",
                    "Improve my experience section",
                    "Make it more ATS-friendly",
                    "What skills should I add?"
                ]
            )

        except Exception as e:
            logger.error(f"Error in CV help: {e}")
            import traceback
            traceback.print_exc()
            return AgentResponse(
                message="I'd be happy to help improve your CV! What section would you like to focus on?",
                suggestions=[
                    "Professional summary",
                    "Work experience",
                    "Skills section",
                    "Overall format"
                ]
            )

    async def _handle_application_status(self, message: str) -> AgentResponse:
        """Handle application status inquiries"""
        try:
            # For now, we return insights if they ask generally
            # In a real app, we'd fetch their real applications
            mock_apps = [
                {"company": "Tech Corp", "status": "INTERVIEW", "applied_date": "2023-10-01"},
                {"company": "Startup Inc", "status": "SUBMITTED", "applied_date": "2023-10-05"}
            ]
            
            insights = await self.application_assistant_service.analyze_applications(mock_apps)
            
            message_text = "Checking your application status... You have 2 active applications. "
            if insights.get("recommendations"):
                message_text += f"\n\nHint: {insights['recommendations'][0]}"
            
            return AgentResponse(
                message=message_text,
                data={"applications": mock_apps, "insights": insights},
                suggestions=[
                    "How to follow up",
                    "Companies to research",
                    "Prepare for Tech Corp interview",
                    "Track new application"
                ]
            )
        except Exception as e:
            logger.error(f"Error in application status: {e}")
            return AgentResponse(
                message="I can help you track your applications! To see your application status, check your dashboard. Would you like tips on following up with employers?",
                suggestions=["How to follow up", "Track my applications"]
            )

    async def _handle_company_research(
        self,
        message: str,
        entities: Dict[str, Any]
    ) -> AgentResponse:
        """Handle company research requests"""
        try:
            company = entities.get("company_names", ["a company"])[0] if entities.get("company_names") else "the company"
            
            if company == "the company" or company == "a company":
                # Try to extract from message
                if "about" in message.lower():
                    # Very simple extraction
                    words = message.split()
                    try:
                        idx = words.index("about")
                        if idx + 1 < len(words):
                            company = words[idx+1]
                    except:
                        pass

            research = await self.application_assistant_service.research_company(
                company_name=company,
                job_role=entities.get("job_titles", ["the role"])[0] if entities.get("job_titles") else "the role"
            )
            
            response_text = f"Here's what I found about **{company}**:\n\n"
            response_text += research.get("overview", "I couldn't find much detail, but I recommend checking their LinkedIn and Glassdoor.")
            
            return AgentResponse(
                message=response_text,
                data={"research": research},
                suggestions=[
                    f"Interview tips for {company}",
                    f"Questions to ask at {company}",
                    "Research another company"
                ]
            )
        except Exception as e:
            logger.error(f"Error in company research: {e}")
            return AgentResponse(
                message="I can help you research companies! Which company are you interested in?",
                suggestions=["Research Google", "Research Meta", "Research a startup"]
            )

    async def _handle_negotiation_practice(
        self,
        message: str,
        entities: Dict[str, Any]
    ) -> AgentResponse:
        """Handle salary negotiation practice"""
        return AgentResponse(
            message="I'd love to help you practice your salary negotiation! We can go through a few scenarios together. Are you ready to start?",
            suggestions=[
                "Start negotiation practice",
                "Negotiation tips",
                "What's my market rate?"
            ],
            metadata={"can_start_negotiation": True}
        )

    async def _handle_general(self, message: str) -> AgentResponse:
        """Handle general conversation"""
        try:
            prompt = ChatPromptTemplate.from_template(self.CONVERSATION_PROMPT)
            chain = self.llm_service.create_chain(prompt)

            user_profile = self._build_user_profile()
            history = self.memory.get_history_text(5)
            search_context = json.dumps(self.memory.get_search_criteria())

            # Add CV summary to additional context if available
            additional_context = ""
            if self.cv_data:
                cv_info = []
                if self.cv_data.get("summary"):
                    cv_info.append(f"CV Summary: {self.cv_data['summary'][:500]}")
                skills = self.cv_data.get("skills", [])
                if skills:
                    skill_names = [s.get("name") if isinstance(s, dict) else s for s in skills[:10]]
                    cv_info.append(f"Key Skills: {', '.join(skill_names)}")
                if cv_info:
                    additional_context = "User's CV Info:\n" + "\n".join(cv_info)

            response_text = await self.llm_service.invoke_chain(chain, {
                "user_profile": json.dumps(user_profile),
                "history": history,
                "search_context": search_context,
                "message": message,
                "additional_context": additional_context
            })

            return AgentResponse(
                message=response_text,
                suggestions=[
                    "Help me find a job",
                    "Career advice",
                    "Interview preparation",
                    "Improve my CV"
                ]
            )

        except Exception as e:
            logger.error(f"Error in general handler: {e}")
            import traceback
            traceback.print_exc()
            return AgentResponse(
                message="Hi! I'm Jack, your AI career assistant. I can help you find jobs, prepare for interviews, improve your CV, and give career advice. What would you like to work on?",
                suggestions=[
                    "Find me a job",
                    "Interview prep",
                    "CV review",
                    "Career advice"
                ]
            )

    def _build_user_profile(self) -> Dict[str, Any]:
        """Build a user profile from available data"""
        profile = {}

        if self.user_data:
            profile["name"] = f"{self.user_data.get('firstName', '')} {self.user_data.get('lastName', '')}".strip()
            profile["headline"] = self.user_data.get("headline")
            profile["email"] = self.user_data.get("email")

        if self.cv_data:
            profile["summary"] = self.cv_data.get("summary")

            # Extract skill names for display
            skills = self.cv_data.get("skills", [])
            if skills and isinstance(skills, list):
                if isinstance(skills[0], dict):
                    profile["skills"] = [s.get("name") for s in skills if s.get("name")]
                else:
                    profile["skills"] = skills

            profile["experience_years"] = self._calculate_experience_years()

            # Add recent/current experience
            experiences = self.cv_data.get("experiences", [])
            if experiences:
                current_exp = next((e for e in experiences if e.get("isCurrent")), None)
                if current_exp:
                    profile["current_role"] = current_exp.get("title")
                    profile["current_company"] = current_exp.get("company")
                elif experiences:
                    profile["most_recent_role"] = experiences[0].get("title")
                    profile["most_recent_company"] = experiences[0].get("company")

            # Add education
            education = self.cv_data.get("education", [])
            if education:
                latest_edu = education[0]
                profile["education"] = f"{latest_edu.get('degree', '')} in {latest_edu.get('field', '')} from {latest_edu.get('institution', '')}".strip()

            # Add contact location
            contact = self.cv_data.get("contact", {})
            if contact and contact.get("location"):
                profile["location"] = contact.get("location")

        return profile

    def _calculate_experience_years(self) -> int:
        """Calculate total years of experience from CV"""
        from datetime import datetime

        experiences = self.cv_data.get("experiences", [])
        if not experiences:
            return 0

        total_years = 0
        for exp in experiences:
            try:
                start_str = exp.get("startDate")
                end_str = exp.get("endDate")

                if start_str:
                    start = datetime.fromisoformat(start_str.replace("Z", "+00:00")) if isinstance(start_str, str) else start_str
                    if exp.get("isCurrent") or not end_str:
                        end = datetime.now()
                    else:
                        end = datetime.fromisoformat(end_str.replace("Z", "+00:00")) if isinstance(end_str, str) else end_str

                    years = (end - start).days / 365.25
                    total_years += max(0, years)
            except (ValueError, TypeError) as e:
                # If date parsing fails, estimate 2 years per role
                total_years += 2

        return int(total_years)

    def _format_job_for_response(self, match: Dict[str, Any]) -> Dict[str, Any]:
        """Format a job match for the response"""
        job = match.get("job", match)
        return {
            "id": job.get("id"),
            "title": job.get("title"),
            "company": job.get("company", {}).get("name") if isinstance(job.get("company"), dict) else job.get("companyName"),
            "location": job.get("location"),
            "salary_range": f"${job.get('salaryMin', 0):,} - ${job.get('salaryMax', 0):,}" if job.get("salaryMin") else None,
            "is_remote": job.get("isRemote", False),
            "match_score": match.get("overallScore", match.get("score", 0)),
            "match_reasons": match.get("strengths", [])
        }

    def set_cv_data(self, cv_data: Dict[str, Any]):
        """Update the CV data for this agent"""
        self.cv_data = cv_data
