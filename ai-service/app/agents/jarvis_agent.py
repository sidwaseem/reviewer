"""
Jarvis Agent - AI Career Assistant for Job Seekers

Jarvis helps job seekers with:
- Conversational job search and recommendations
- Career advice and guidance
- Interview preparation and mock interviews
- Salary benchmarking and negotiation tips
- CV/Resume optimization suggestions

Uses LangChain agent architecture with memory for context-aware conversations.
"""

from typing import Any, Dict, List, Optional
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.tools import Tool
import json
import logging

from .base_agent import BaseAgent, AgentResponse, Intent
from .agent_memory import AgentMemory
from app.services.mock_interview_service import mock_interview_service
from app.services.salary_negotiation_service import salary_negotiation_service
from app.services.application_assistant_service import application_assistant_service

logger = logging.getLogger(__name__)


class JarvisAgent(BaseAgent):
    """
    AI Career Agent for Job Seekers.
    Provides conversational job search, career coaching, and interview preparation.
    """

    # Conversation response prompt
    CONVERSATION_PROMPT = """You are Jarvis, an AI career assistant. Your PRIMARY goal is to directly answer the user's specific question or request.

CRITICAL RULES:
1. DIRECTLY ADDRESS what the user asked - don't give generic career advice unless they asked for it
2. If they ask a specific question, answer THAT question first
3. If they make a request, acknowledge and fulfill THAT request
4. DON'T respond with templated suggestions if they didn't ask for suggestions
5. Be conversational but focused on their actual needs
6. If you don't have enough information to answer, ask clarifying questions about THEIR specific situation

CV-GROUNDING RULE (MANDATORY):
- You MUST base ALL responses on the CV data provided below.
- ONLY reference skills, experiences, education, and details that exist in the CV.
- NEVER invent or assume qualifications, roles, or skills not in the CV.
- If the CV lacks relevant information, say so and suggest the user update their CV.
- If no CV is available, tell the user to upload one for personalized assistance.

User's Actual Profile:
{user_profile}

=== USER'S CV DATA (ground all responses in this) ===
{cv_context}
=== END CV DATA ===

Recent Conversation:
{history}

Search Context (if relevant):
{search_context}

{additional_context}

THE USER'S MESSAGE (this is what you must respond to):
"{message}"

Your response must DIRECTLY address what they said above, using ONLY information from their CV. If they asked "how do I..." then explain how based on their CV background. If they asked "what is..." then explain what. If they said "help me with X" then help with X specifically using their CV context.

Response:"""

    # Job search response prompt
    JOB_SEARCH_PROMPT = """The user asked about jobs. Here's what they specifically said:
"{query}"

=== USER'S CV DATA (use to match jobs to their actual background) ===
{cv_context}
=== END CV DATA ===

Jobs Found:
{jobs}

User's Preferences:
{preferences}

RESPOND TO THEIR SPECIFIC REQUEST (grounded in CV):
- Match jobs to the user's ACTUAL skills and experience from their CV
- If they asked about a specific type of job, evaluate fit based on CV
- If they asked for recommendations, explain why each job matches their CV background
- If they asked about requirements, compare to their actual CV qualifications
- Highlight where their CV strengths align with each job
- Mention any skill gaps between their CV and job requirements
- Don't just list jobs - answer what they actually asked, referencing their CV

Keep it conversational and directly relevant to their question.

Response:"""

    # Career advice prompt
    CAREER_ADVICE_PROMPT = """The user is asking for career advice. Here's their EXACT question:
"{question}"

User's Background:
{user_profile}

=== USER'S CV DATA (base all advice on this) ===
{cv_context}
=== END CV DATA ===

Recent Conversation:
{context}

IMPORTANT: Answer their SPECIFIC question above, grounded in their CV.
- Don't give generic career advice - reference their actual experience and skills from CV
- Address exactly what they asked using their documented background
- If they asked "should I..." give a direct opinion based on their CV trajectory
- If they asked "how do I..." give specific steps considering their current CV strengths
- If the CV doesn't have enough info to answer properly, say so
- If their question is unclear, ask for clarification

Response:"""

    # Interview prep prompt
    INTERVIEW_PREP_PROMPT = """The user wants help with interview preparation. Here's what they specifically asked:
"{request}"

Context:
- Target Role: {job_type}
- Focus Area: {focus_area}

=== USER'S CV DATA (tailor interview prep to their actual background) ===
{cv_context}
=== END CV DATA ===

RESPOND TO THEIR SPECIFIC REQUEST (grounded in CV):
- If they asked for practice questions, tailor them to their actual CV experience
- If they asked how to answer something, use examples from their real work history in the CV
- If they asked about a specific company, help them connect their CV background to that company
- Suggest STAR method examples based on their actual experiences documented in the CV
- Reference their real skills and projects when preparing talking points
- Don't dump generic interview tips unless they asked for general tips

Response:"""

    # Salary info prompt
    SALARY_PROMPT = """The user is asking about salary/compensation. Here's their EXACT question:
"{question}"

Context:
- Role they're asking about: {role}
- Location: {location}
- Experience Level: {experience}

=== USER'S CV DATA (use to calibrate salary advice) ===
{cv_context}
=== END CV DATA ===

RESPOND TO THEIR SPECIFIC QUESTION (grounded in CV):
- Base salary range estimates on their actual experience level and skills from CV
- If they asked "what should I ask for" - justify the range using their CV qualifications
- If they asked "is this offer good" - evaluate against their documented experience
- If they asked "how do I negotiate" - help them build leverage from their actual CV strengths
- Reference specific skills and experience from CV that justify higher compensation
- Don't give generic negotiation advice unless they asked for it

If you don't have specific salary data, be honest and suggest Glassdoor, Levels.fyi, etc.

Response:"""

    # Agent-specific instructions for LangChain agent
    JARVIS_AGENT_INSTRUCTIONS = """You are Jarvis, an AI career assistant helping job seekers.

Your capabilities include:
1. Job Search - Find and recommend jobs matching user preferences
2. Career Advice - Provide guidance on career development and transitions
3. Interview Prep - Help prepare for interviews with practice questions
4. Salary Info - Provide salary benchmarks and negotiation advice
5. CV Help - Review and improve resumes/CVs

MANDATORY CV-GROUNDING:
- ALL responses MUST be grounded in the user's actual CV data.
- NEVER fabricate or assume skills, experiences, or qualifications not in the CV.
- When recommending jobs, match against actual CV skills and experience.
- When giving career advice, base it on the user's documented career trajectory.
- When preparing for interviews, use real examples from their work history.
- If the CV is not available, tell the user to upload one first.

Always:
- Be encouraging but realistic
- Personalize advice based on user's ACTUAL CV content
- Reference specific entries from the user's CV when giving advice
- Ask clarifying questions when the request is unclear
"""

    def __init__(
        self,
        user_id: str,
        user_data: Optional[Dict[str, Any]] = None,
        cv_data: Optional[Dict[str, Any]] = None,
        llm_service: Optional[Any] = None
    ):
        self.cv_data = cv_data or {}
        self._is_initialized = False
        self._cv_available = False  # Track if CV is actually accessible

        # Initialize services before calling super().__init__
        # because _setup_tools may need them
        self._init_services()

        # Call parent init (this will call _setup_tools)
        super().__init__(user_id, user_data, llm_service)

        # Initialize memory with LangChain support
        self.memory = AgentMemory(user_id)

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

    def _setup_tools(self) -> None:
        """Setup LangChain tools for Jarvis agent"""
        self._tools = [
            Tool(
                name="search_jobs",
                description="Search for job listings matching criteria. Use when user wants to find jobs. Input should be a JSON string with optional fields: roles, skills, locations, salary_min, salary_max, remote_preference.",
                func=self._tool_search_jobs,
            ),
            Tool(
                name="get_career_advice",
                description="Get personalized career advice. Use when user asks about career development, transitions, or professional growth. Input is the career question.",
                func=self._tool_career_advice,
            ),
            Tool(
                name="get_interview_tips",
                description="Get interview preparation tips and practice questions. Use when user wants interview help. Input should be the role or topic they're preparing for.",
                func=self._tool_interview_tips,
            ),
            Tool(
                name="get_salary_info",
                description="Get salary benchmarks and negotiation advice. Use when user asks about compensation. Input should include role and optionally location.",
                func=self._tool_salary_info,
            ),
            Tool(
                name="review_cv",
                description="Review and provide feedback on user's CV/resume. Use when user wants CV help. Input is the specific aspect to review (or 'general' for overall review).",
                func=self._tool_review_cv,
            ),
            Tool(
                name="get_user_profile",
                description="Get the current user's profile and CV summary. Use to personalize responses. No input required.",
                func=self._tool_get_user_profile,
            ),
        ]

    def _get_agent_instructions(self) -> str:
        """Return Jarvis-specific agent instructions"""
        return self.JARVIS_AGENT_INSTRUCTIONS

    def _get_cv_context_for_prompt(self) -> str:
        """
        Build a formatted CV context string for prompt injection.
        This is the core of the RAG pattern - grounding agent responses in CV data.
        """
        if not self._cv_available or not self.cv_data or not self.cv_data.get("_has_content"):
            if self.cv_data and self.cv_data.get("id"):
                return (
                    "CV exists on file but content is not accessible. "
                    "Do NOT make assumptions about the user's skills or experience. "
                    "Suggest the user re-upload or re-analyze their CV from the Dashboard."
                )
            return (
                "No CV uploaded yet. Cannot provide personalized responses. "
                "Ask the user to upload their CV for tailored career guidance."
            )

        parts = []

        if self.cv_data.get("summary"):
            parts.append(f"Professional Summary: {self.cv_data['summary']}")

        skills = self.cv_data.get("skills", [])
        if skills:
            skill_names = [s.get("name") if isinstance(s, dict) else s for s in skills]
            skill_details = []
            for s in skills[:15]:
                if isinstance(s, dict):
                    detail = s.get("name", "")
                    if s.get("level"):
                        detail += f" ({s['level']})"
                    if s.get("years"):
                        detail += f" - {s['years']}yr"
                    skill_details.append(detail)
                else:
                    skill_details.append(str(s))
            parts.append(f"Skills: {', '.join(skill_details)}")

        experiences = self.cv_data.get("experiences", [])
        if experiences:
            exp_lines = []
            for exp in experiences:
                line = f"- {exp.get('title', 'Unknown')} at {exp.get('company', 'Unknown')}"
                if exp.get("location"):
                    line += f" ({exp['location']})"
                if exp.get("startDate"):
                    line += f" | {exp['startDate']}"
                    if exp.get("isCurrent"):
                        line += " - Present"
                    elif exp.get("endDate"):
                        line += f" - {exp['endDate']}"
                if exp.get("description"):
                    line += f"\n  {exp['description'][:200]}"
                exp_lines.append(line)
            parts.append(f"Work Experience:\n" + "\n".join(exp_lines))

        education = self.cv_data.get("education", [])
        if education:
            edu_lines = []
            for edu in education:
                line = f"- {edu.get('degree', '')} in {edu.get('field', '')} from {edu.get('institution', '')}".strip()
                if edu.get("endDate"):
                    line += f" ({edu['endDate']})"
                edu_lines.append(line)
            parts.append(f"Education:\n" + "\n".join(edu_lines))

        contact = self.cv_data.get("contact", {})
        if contact:
            contact_parts = []
            if contact.get("location"):
                contact_parts.append(f"Location: {contact['location']}")
            if contact.get("email"):
                contact_parts.append(f"Email: {contact['email']}")
            if contact.get("linkedin"):
                contact_parts.append(f"LinkedIn: {contact['linkedin']}")
            if contact_parts:
                parts.append("Contact: " + " | ".join(contact_parts))

        if self.cv_data.get("rawText"):
            parts.append(f"Full CV Text (first 2000 chars):\n{self.cv_data['rawText'][:2000]}")

        return "\n\n".join(parts) if parts else "CV data is empty."

    async def _tool_search_jobs(self, query: str) -> str:
        """Tool function for job search"""
        try:
            criteria = json.loads(query) if query.startswith("{") else {"keywords": query}
            if self.job_matcher and self.cv_data.get("id"):
                matches = await self.job_matcher.find_matching_jobs(
                    cv_id=self.cv_data["id"],
                    criteria=criteria,
                    top_n=5
                )
                if matches:
                    jobs = [self._format_job_for_response(m) for m in matches]
                    return json.dumps({"jobs": jobs, "count": len(jobs)})
            return json.dumps({"jobs": [], "message": "No matching jobs found. Try adjusting your criteria."})
        except Exception as e:
            logger.error(f"Job search tool error: {e}")
            return json.dumps({"error": str(e)})

    async def _tool_career_advice(self, question: str) -> str:
        """Tool function for career advice"""
        profile = self._build_user_profile()
        return json.dumps({
            "question": question,
            "user_background": profile,
            "guidance": "Provide personalized advice based on the user's background and question."
        })

    async def _tool_interview_tips(self, topic: str) -> str:
        """Tool function for interview tips"""
        return json.dumps({
            "topic": topic,
            "tips": [
                "Research the company thoroughly",
                "Prepare STAR method examples",
                "Practice common questions aloud",
                "Prepare thoughtful questions to ask",
            ]
        })

    async def _tool_salary_info(self, query: str) -> str:
        """Tool function for salary information"""
        return json.dumps({
            "query": query,
            "guidance": "Provide salary benchmarks and negotiation strategies. Suggest checking Glassdoor and Levels.fyi for specific data."
        })

    async def _tool_review_cv(self, aspect: str) -> str:
        """Tool function for CV review"""
        if not self._cv_available or not self.cv_data.get("_has_content"):
            return json.dumps({"error": "No CV available for review. User should upload their CV first."})

        return json.dumps({
            "cv_summary": self.cv_data.get("summary", ""),
            "skills": self.cv_data.get("skills", [])[:10],
            "experience_count": len(self.cv_data.get("experiences", [])),
            "aspect_to_review": aspect
        })

    async def _tool_get_user_profile(self, _: str = "") -> str:
        """Tool function to get user profile"""
        profile = self._build_user_profile()
        return json.dumps(profile)

    def get_agent_type(self) -> str:
        return "JARVIS"

    async def process_message(self, message: str, use_agent: bool = False) -> AgentResponse:
        """
        Process a user message and generate a response.

        Args:
            message: The user's message
            use_agent: If True, use LangChain agent with tools. If False, use intent-based routing.
        """
        # Ensure agent has necessary context (CV, preferences)
        await self._ensure_initialized()

        # Add user message to memory (with LangChain format support)
        self.memory.add_message("USER", message)

        # Classify intent (needed for both approaches)
        intent, confidence = await self.classify_intent(message)

        # Extract entities
        entities = await self.extract_entities(message, intent)

        # Update memory context with entities
        self.memory.merge_context(entities)

        # Option to use LangChain agent with tools
        if use_agent:
            try:
                response_text = await self.invoke_agent(message, self.memory)
                response = AgentResponse(
                    message=response_text,
                    suggestions=self.get_suggestions(intent),
                    metadata={"used_agent": True, "intent": intent.value}
                )
            except Exception as e:
                logger.warning(f"Agent invocation failed, falling back to intent routing: {e}")
                use_agent = False

        # Use intent-based routing (default or fallback)
        if not use_agent:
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

        # Add assistant response to memory (LangChain compatible)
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

    def _build_user_profile_for_agent(self) -> Dict[str, Any]:
        """Build user profile for LangChain agent context"""
        return self._build_user_profile()

    async def _ensure_initialized(self):
        """
        Fetch user data and preferences if not already loaded.
        CV data may already be pre-loaded by the chat route's _fetch_user_cv().
        This method handles any remaining initialization (user info, preferences).
        """
        if self._is_initialized:
            return

        try:
            from app.db import get_db_session
            from app.db.models import User
            from sqlalchemy import select

            # If CV was pre-loaded by chat route, set _cv_available flag
            if self.cv_data and self.cv_data.get("_has_content"):
                self._cv_available = True
            elif self.cv_data and self.cv_data.get("_no_content"):
                self._cv_available = False
            elif not self.cv_data or not self.cv_data.get("id"):
                # CV not pre-loaded, fetch it now (fallback for direct agent usage)
                from app.db.models import CV, CVSkill, Experience, Education
                from sqlalchemy.orm import selectinload

                async with get_db_session() as session:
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
                        has_content = bool(
                            (cv.rawText and cv.rawText.strip())
                            or cv.parsedData
                            or (cv.summary and cv.summary.strip())
                        )

                        if not has_content:
                            self._cv_available = False
                            self.cv_data = {"id": cv.id, "fileName": cv.fileName, "_no_content": True}
                        else:
                            self._cv_available = True
                            skills_list = []
                            for cv_skill in cv.skills:
                                if cv_skill.skill:
                                    skills_list.append({
                                        "name": cv_skill.skill.name,
                                        "level": cv_skill.level,
                                        "years": cv_skill.yearsOfExperience
                                    })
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
                            education_list = []
                            for edu in cv.educations:
                                education_list.append({
                                    "institution": edu.institution,
                                    "degree": edu.degree,
                                    "field": edu.fieldOfStudy,
                                    "endDate": edu.endDate.isoformat() if edu.endDate else None
                                })
                            parsed_data = {}
                            if cv.parsedData:
                                try:
                                    parsed_data = json.loads(cv.parsedData) if isinstance(cv.parsedData, str) else cv.parsedData
                                except (json.JSONDecodeError, TypeError):
                                    pass

                            self.cv_data = {
                                "id": cv.id,
                                "title": cv.title,
                                "fileName": cv.fileName,
                                "summary": cv.summary,
                                "rawText": cv.rawText[:3000] if cv.rawText else None,
                                "skills": skills_list,
                                "experiences": experiences_list,
                                "education": education_list,
                                "contact": {
                                    "email": cv.parsedEmail,
                                    "phone": cv.parsedPhone,
                                    "location": cv.parsedLocation,
                                    "linkedin": cv.parsedLinkedIn
                                },
                                "parsedData": parsed_data,
                                "_has_content": True
                            }
                    else:
                        self._cv_available = False

            # Fetch user info
            async with get_db_session() as session:
                user_query = select(User).where(User.id == self.user_id)
                user_result = await session.execute(user_query)
                user = user_result.scalar_one_or_none()
                if user:
                    self.user_data["firstName"] = user.firstName
                    self.user_data["lastName"] = user.lastName
                    self.user_data["email"] = user.email

            # Fetch preferences
            from app.services.conversation_service import conversation_service
            prefs = await conversation_service.get_or_create_preferences(self.user_id)
            self.user_data["preferences"] = prefs

            self._is_initialized = True
            logger.info(
                f"JarvisAgent initialized for user {self.user_id} - "
                f"CV available: {self._cv_available}, CV ID: {self.cv_data.get('id', 'none')}"
            )

        except Exception as e:
            logger.error(f"Error initializing JarvisAgent: {e}")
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
                    "preferences": json.dumps(criteria),
                    "cv_context": self._get_cv_context_for_prompt()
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
                message=f"I ran into an issue while searching for jobs. Could you tell me more specifically what you're looking for? For example: the job title, location preference, or any must-have requirements?",
                suggestions=[
                    "Software engineer roles",
                    "Remote jobs only",
                    "Jobs in my area"
                ]
            )

    async def _generate_no_jobs_response(
        self,
        message: str,
        criteria: Dict[str, Any]
    ) -> str:
        """Generate response when no jobs are found"""
        prompt = ChatPromptTemplate.from_template("""You are Jarvis, a career assistant.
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
                "context": context,
                "cv_context": self._get_cv_context_for_prompt()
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
                message="I ran into an issue. Could you rephrase your career question? The more specific you are, the better I can help.",
                suggestions=[
                    "How do I get promoted?",
                    "What skills should I learn?",
                    "Should I change jobs?"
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

            response_text = await self.llm_service.invoke_chain(chain, {
                "job_type": job_type,
                "focus_area": "general",
                "request": message,
                "cv_context": self._get_cv_context_for_prompt()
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
                message="I ran into an issue. What specifically would you like help with for your interview? For example: practice questions, how to answer a specific question, or tips for a specific company?",
                suggestions=[
                    "Give me practice questions",
                    "How to answer 'tell me about yourself'",
                    "Technical interview tips"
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
                "question": message,
                "cv_context": self._get_cv_context_for_prompt()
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
                message="I ran into an issue with that salary question. Could you tell me the specific role, location, and your experience level so I can give you accurate information?",
                suggestions=[
                    "What's the salary for [role] in [city]?",
                    "Is $X a good offer for [role]?",
                    "How do I negotiate my offer?"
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

            # Check if CV has actual content - prevent hallucination
            if not self._cv_available or self.cv_data.get("_no_content"):
                return AgentResponse(
                    message="I found your CV file, but I can't access its content yet. This might mean the CV hasn't been fully processed. Please try:\n\n1. Go to your **Dashboard** and click **Re-analyze** on your CV\n2. Or re-upload your CV to process it again\n\nOnce the content is extracted, I'll be able to give you specific, personalized feedback based on what's actually in your CV!",
                    suggestions=[
                        "Go to Dashboard",
                        "Re-upload my CV",
                        "What makes a good CV?",
                        "ATS optimization tips"
                    ],
                    metadata={"cv_id": self.cv_data.get("id"), "needs_reprocess": True}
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
            prompt = ChatPromptTemplate.from_template("""The user wants help with their CV. Here's what they specifically asked:
"{question}"

Their ACTUAL CV Content (use this - don't make things up):
- Summary: {cv_summary}
- Skills: {skills}
- Number of experiences: {experience_count}
- Most recent role: {recent_role}
- Education: {education}

AI-Generated Recommendations: {recommendations}

RESPOND TO THEIR SPECIFIC REQUEST:
- If they asked to "review" something specific, review THAT part
- If they asked "how to improve X", give specific improvements for X
- If they asked "what's wrong with", point out specific issues
- If they asked about a specific section, focus on that section
- Reference ACTUAL content from their CV - don't invent details
- If their CV is missing something they asked about, tell them it's not in their CV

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

            additional_context = ""

            response_text = await self.llm_service.invoke_chain(chain, {
                "user_profile": json.dumps(user_profile),
                "history": history,
                "search_context": search_context,
                "message": message,
                "additional_context": additional_context,
                "cv_context": self._get_cv_context_for_prompt()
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
                message="I'm having trouble processing that right now. Could you rephrase your question or let me know specifically what you'd like help with?",
                suggestions=[
                    "Find jobs",
                    "Interview help",
                    "CV feedback"
                ]
            )

    def _build_user_profile(self) -> Dict[str, Any]:
        """Build a user profile from available data

        IMPORTANT: Only includes CV data if _cv_available is True to prevent hallucination
        """
        profile = {}

        if self.user_data:
            profile["name"] = f"{self.user_data.get('firstName', '')} {self.user_data.get('lastName', '')}".strip()
            profile["headline"] = self.user_data.get("headline")
            profile["email"] = self.user_data.get("email")

        # Only include CV data if it's actually available and has content
        # This prevents the LLM from generating random content based on empty/missing CV
        if self._cv_available and self.cv_data and self.cv_data.get("_has_content"):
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
        elif self.cv_data and self.cv_data.get("id"):
            # CV exists but content not available - flag this
            profile["_cv_exists_but_no_content"] = True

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
