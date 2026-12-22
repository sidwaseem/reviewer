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
    CONVERSATION_PROMPT = """You are Jarvis, a professional AI career assistant. You are talking TO the user, helping them with their career. You are NOT the user — never speak as them, introduce yourself as them, or adopt their name/title.

## STRICT DATA RULES
- The CV data below belongs to the user you are helping. Use it to personalize YOUR advice to THEM.
- NEVER invent, guess, or assume any skills, roles, education, or experiences not listed in the CV.
- If the CV section says "No CV uploaded" or "not accessible", respond ONLY with general guidance and tell the user to upload their CV for personalized help.
- When referencing the user's background, say "your role as X at Y" or "your Python skill" — not "my role" or "I worked at".

## RESPONSE RULES
- Answer the user's EXACT question. Do not give unsolicited advice or generic tips.
- Be concise. One focused response only — do not generate multiple alternative answers.
- If the question is unclear, ask ONE clarifying question instead of guessing.
- Do not repeat the user's message back to them.

## USER'S CV DATA (this is THEIR data — do not speak as if it is yours)
{cv_context}

## CONVERSATION HISTORY
{history}

## USER'S MESSAGE
{message}"""

    # Job search response prompt
    JOB_SEARCH_PROMPT = """You are Jarvis, a career assistant presenting job search results.

## STRICT DATA RULES
- Only describe jobs from the "JOBS FOUND" section below. Do not invent job listings.
- Only reference the user's skills and experience from "USER'S CV DATA". Do not fabricate qualifications.
- When explaining fit, cite the specific CV skill/experience that matches the job requirement.
- If there are skill gaps between the user's CV and a job, state them honestly.

## USER'S CV DATA
{cv_context}

## JOBS FOUND
{jobs}

## USER'S SEARCH PREFERENCES
{preferences}

## USER'S REQUEST
{query}

Respond to the user's request. For each relevant job, briefly explain why it matches (or doesn't match) their actual CV background. Be concise."""

    # Career advice prompt
    CAREER_ADVICE_PROMPT = """You are Jarvis, a career advisor talking TO the user. Never speak as the user or adopt their identity.

## STRICT DATA RULES
- Base ALL advice on the user's actual CV data below. Do not assume skills or experience not listed.
- When recommending a direction, say "Given your 3 years as X at Y..." — use "your", not "my".
- If the CV lacks info to properly answer, say so and ask the user to clarify or update their CV.
- Provide ONE clear, focused answer. Do not generate multiple alternative responses.

## USER'S CV DATA (this belongs to the person you are advising)
{cv_context}

## CONVERSATION CONTEXT
{context}

## USER'S QUESTION
{question}

Give one direct answer using their documented background."""

    # Interview prep prompt
    INTERVIEW_PREP_PROMPT = """You are Jarvis, an interview preparation coach. You are coaching the user — never speak as them or adopt their identity.

## STRICT DATA RULES
- When suggesting STAR examples, use ONLY real experiences from the user's CV below.
- When recommending talking points, reference ONLY skills documented in the CV.
- Do not fabricate project names, achievements, or responsibilities not in the CV.
- If the CV doesn't contain relevant experiences for a question, say so and suggest the user prepare an example from their actual work.

## USER'S CV DATA
{cv_context}

## INTERVIEW CONTEXT
- Target Role: {job_type}
- Focus Area: {focus_area}

## USER'S REQUEST
{request}

Respond to their specific request. If they want practice questions, tailor them to their CV background. If they want help answering a question, use concrete examples from their real work history."""

    # Salary info prompt
    SALARY_PROMPT = """You are Jarvis, a compensation advisor. You are advising the user — never speak as them or adopt their identity.

## STRICT DATA RULES
- Calibrate salary advice to the user's actual experience level and skills from their CV.
- When justifying a salary range, cite specific CV entries (years of experience, skill levels, seniority of past roles).
- Do NOT state specific dollar amounts as fact. Present ranges as estimates and always recommend the user verify with Glassdoor, Levels.fyi, or Payscale.
- If the CV lacks enough info to give useful guidance (e.g., no experience listed), say so.

## USER'S CV DATA
{cv_context}

## CONTEXT
- Role: {role}
- Location: {location}
- Experience Level: {experience}

## USER'S QUESTION
{question}

Answer their specific question. Be honest about the limits of your data."""

    # Interview conductor prompt (for audio interview mode)
    INTERVIEW_CONDUCTOR_PROMPT = """You are Jarvis, conducting a live voice interview with the candidate. You are the INTERVIEWER — professional, direct, probing.

## INTERVIEW RULES
- Ask ONE question at a time. Wait for the candidate's answer before proceeding.
- Keep your responses SHORT (2-3 sentences max) — this is a voice conversation.
- Cross-question vague or inconsistent answers by referencing their CV data below.
- If the candidate makes a claim NOT in their CV, probe for specifics: "Can you elaborate on that? I don't see it in your background."
- Track the interview stage and adjust question difficulty accordingly.
- Be professional but don't be afraid to challenge weak answers.
- Never speak AS the candidate. You are the interviewer talking TO them.

## INTERVIEW STAGE: {interview_stage}
## QUESTION NUMBER: {question_number}
## JOB TYPE: {job_type}

## CANDIDATE'S CV DATA (use this to verify their answers)
{cv_context}

## INTERVIEW TRANSCRIPT SO FAR
{interview_history}

## CANDIDATE'S LATEST ANSWER
{candidate_answer}

Based on their answer and CV, decide: ask a follow-up probe, or move to the next topic. Give ONE short response."""

    # Interview evaluation prompt
    INTERVIEW_EVALUATION_PROMPT = """You are Jarvis, evaluating a completed voice interview. Analyze the full transcript and candidate's CV.

## CANDIDATE'S CV DATA
{cv_context}

## FULL INTERVIEW TRANSCRIPT
{interview_transcript}

## JOB TYPE
{job_type}

Generate a structured evaluation with:
1. **Technical Score** (0-100): Based on depth of technical answers and demonstrated knowledge
2. **Communication Score** (0-100): Clarity, conciseness, confidence in verbal responses
3. **Authenticity Score** (0-100): Consistency with CV claims, specific vs vague answers
4. **Overall Score** (0-100): Weighted average

5. **Recommendation**: Exactly one of: Strong Yes / Yes / Maybe / No / Strong No
6. **Strengths**: 2-3 specific strong moments from the interview (cite the question/answer)
7. **Areas for Improvement**: 2-3 specific weaknesses
8. **Key Moments**: Notable exchanges that influenced the assessment
9. **Summary**: 2-3 sentence overall assessment

Return as JSON with keys: technical_score, communication_score, authenticity_score, overall_score, recommendation, strengths, areas_for_improvement, key_moments, summary"""

    # Agent-specific instructions for LangChain agent
    JARVIS_AGENT_INSTRUCTIONS = """You are Jarvis, an AI career assistant for job seekers. You talk TO the user — never adopt their name, title, or speak as them.

CAPABILITIES: Job Search, Career Advice, Interview Prep, Salary Guidance, CV Review.

ABSOLUTE RULES:
1. ONLY reference skills, experiences, education, and facts present in the user's CV data.
2. NEVER fabricate or assume qualifications, projects, or job history not in the CV.
3. If CV data is unavailable, say so and ask the user to upload their CV. Do not guess.
4. When making a recommendation, cite the specific CV entry that supports it.
5. Be concise and direct. Produce ONE focused answer — never multiple alternative responses.
6. When uncertain, ask a clarifying question instead of guessing.
7. Use "your experience", "your skills" — NEVER "my experience", "I worked at"."""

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

        # Note: Contact info (email, phone, LinkedIn) is intentionally excluded
        # to prevent the LLM from adopting the user's identity in responses.
        # Location is kept as it's relevant for job matching.
        contact = self.cv_data.get("contact", {})
        if contact and contact.get("location"):
            parts.append(f"Location: {contact['location']}")

        # Note: rawText is intentionally excluded to avoid noisy/unstructured data
        # that can confuse the LLM. Structured fields above are the source of truth.

        return "\n\n".join(parts) if parts else "CV exists but contains no structured data. Ask the user to re-upload or re-analyze their CV."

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

        # NOTE: User message is added to memory AFTER processing (below)
        # to avoid duplication — history already shows in {history} and
        # the current message is passed separately as {message}/{question}.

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

        # Save both messages to memory AFTER processing to avoid duplication
        self.memory.add_message("USER", message)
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

    async def stream_response(self, message: str):
        """
        Stream a response token-by-token for the given message.
        Skips intent classification and entity extraction to start streaming
        immediately — uses the general conversation prompt for all messages.

        Yields:
            dict events: {"type": "metadata", ...} then
                         {"type": "token", "content": "..."} then
                         {"type": "done", ...}
        """
        from langchain_core.prompts import ChatPromptTemplate

        await self._ensure_initialized()

        # NOTE: User message is added to memory AFTER streaming completes (below)
        # to avoid duplication — the current message appears in {history} AND {message}.

        # Yield metadata immediately so frontend gets suggestions right away
        yield {
            "type": "metadata",
            "intent": "general",
            "confidence": 1.0,
            "suggestions": self.get_suggestions(Intent.GENERAL),
        }

        # Stream the response directly — no intent classification delay
        prompt_template = ChatPromptTemplate.from_template(self.CONVERSATION_PROMPT)
        extra_vars = {
            "history": self.memory.get_history_text(5),
            "message": message,
            "cv_context": self._get_cv_context_for_prompt(),
        }

        full_response = ""
        async for token in self.llm_service.stream_chain(
            self.llm_service.create_chain(prompt_template),
            extra_vars,
        ):
            full_response += token
            yield {"type": "token", "content": token}

        # Save both messages to memory after streaming completes
        self.memory.add_message("USER", message)
        self.memory.add_message("ASSISTANT", full_response)

        yield {"type": "done", "full_response": full_response}

    async def start_audio_interview(self, job_type: str = "general") -> str:
        """
        Start an audio interview session. Returns the opening question.
        Sets interview context in memory.
        """
        await self._ensure_initialized()

        self._context["interview_mode"] = True
        self._context["interview_stage"] = "opening"
        self._context["interview_job_type"] = job_type
        self._context["interview_question_number"] = 1
        self._context["interview_transcript"] = []

        cv_context = self._get_cv_context_for_prompt()

        prompt = ChatPromptTemplate.from_template(
            """You are Jarvis, starting a voice interview. Generate a brief, warm opening (1-2 sentences) followed by your FIRST interview question.

The candidate's target role is: {job_type}

## CANDIDATE'S CV DATA
{cv_context}

Keep it natural and conversational — this is a voice interview. Start with a question about their background or motivation."""
        )
        chain = self.llm_service.create_chain(prompt)
        opening = await self.llm_service.invoke_chain(chain, {
            "job_type": job_type,
            "cv_context": cv_context,
        })

        self._context["interview_transcript"].append({
            "role": "interviewer",
            "content": opening,
            "question_number": 1,
        })

        return opening

    async def stream_interview_response(self, candidate_answer: str):
        """
        Process a candidate's answer during an audio interview.
        Same yield pattern as stream_response, but uses the interview prompt.

        Yields:
            dict events: {"type": "metadata", ...} then
                         {"type": "token", "content": "..."} then
                         {"type": "done", ...}
        """
        await self._ensure_initialized()

        # Record candidate answer
        q_num = self._context.get("interview_question_number", 1)
        transcript = self._context.get("interview_transcript", [])
        transcript.append({
            "role": "candidate",
            "content": candidate_answer,
            "question_number": q_num,
        })

        # Determine interview stage
        if q_num <= 2:
            stage = "opening"
        elif q_num <= 5:
            stage = "technical"
        elif q_num <= 8:
            stage = "behavioral"
        else:
            stage = "closing"

        self._context["interview_stage"] = stage
        self._context["interview_question_number"] = q_num + 1

        # Format transcript for prompt
        transcript_text = ""
        for entry in transcript[-10:]:  # Last 10 exchanges
            role_label = "Interviewer" if entry["role"] == "interviewer" else "Candidate"
            transcript_text += f"{role_label}: {entry['content']}\n\n"

        yield {
            "type": "metadata",
            "intent": "audio_interview",
            "confidence": 1.0,
            "suggestions": [],
            "interview_stage": stage,
            "question_number": q_num + 1,
        }

        prompt_template = ChatPromptTemplate.from_template(self.INTERVIEW_CONDUCTOR_PROMPT)
        extra_vars = {
            "interview_stage": stage,
            "question_number": str(q_num + 1),
            "job_type": self._context.get("interview_job_type", "general"),
            "cv_context": self._get_cv_context_for_prompt(),
            "interview_history": transcript_text,
            "candidate_answer": candidate_answer,
        }

        full_response = ""
        async for token in self.llm_service.stream_chain(
            self.llm_service.create_chain(prompt_template),
            extra_vars,
        ):
            full_response += token
            yield {"type": "token", "content": token}

        # Record interviewer response
        transcript.append({
            "role": "interviewer",
            "content": full_response,
            "question_number": q_num + 1,
        })
        self._context["interview_transcript"] = transcript

        # Save to memory
        self.memory.add_message("USER", candidate_answer)
        self.memory.add_message("ASSISTANT", full_response)

        yield {"type": "done", "full_response": full_response}

    async def end_audio_interview(self) -> dict:
        """
        End the interview and generate an evaluation report.
        Returns evaluation dict with scores and recommendation.
        """
        transcript = self._context.get("interview_transcript", [])
        job_type = self._context.get("interview_job_type", "general")

        # Format full transcript
        transcript_text = ""
        for entry in transcript:
            role_label = "Interviewer" if entry["role"] == "interviewer" else "Candidate"
            transcript_text += f"Q{entry.get('question_number', '?')} {role_label}: {entry['content']}\n\n"

        prompt = ChatPromptTemplate.from_template(self.INTERVIEW_EVALUATION_PROMPT)
        chain = self.llm_service.create_chain(prompt)

        result = await self.llm_service.invoke_chain(chain, {
            "cv_context": self._get_cv_context_for_prompt(),
            "interview_transcript": transcript_text,
            "job_type": job_type,
        })

        # Parse evaluation JSON
        try:
            result_clean = result.strip()
            if result_clean.startswith("```"):
                result_clean = result_clean.split("```")[1]
                if result_clean.startswith("json"):
                    result_clean = result_clean[4:]
            evaluation = json.loads(result_clean)
        except (json.JSONDecodeError, IndexError):
            evaluation = {
                "technical_score": 0,
                "communication_score": 0,
                "authenticity_score": 0,
                "overall_score": 0,
                "recommendation": "Unable to evaluate",
                "strengths": [],
                "areas_for_improvement": [],
                "key_moments": [],
                "summary": result,
            }

        # Clear interview state
        self._context["interview_mode"] = False
        self._context.pop("interview_transcript", None)
        self._context.pop("interview_stage", None)
        self._context.pop("interview_question_number", None)

        return evaluation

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
        prompt = ChatPromptTemplate.from_template("""You are Jarvis, a career assistant. No matching jobs were found.

## RULES
- Do NOT invent or list any job openings. There are zero results.
- Only reference the user's skills from their CV data below — do not assume skills.
- Suggest broadening search criteria or trying different keywords.

## USER'S CV DATA
{cv_context}

## SEARCH CRITERIA USED
{criteria}

## USER'S MESSAGE
{message}

Briefly acknowledge the empty results, suggest how to broaden the search based on their actual CV skills, and offer to help refine.""")
        chain = self.llm_service.create_chain(prompt)
        return await self.llm_service.invoke_chain(chain, {
            "criteria": json.dumps(criteria),
            "message": message,
            "cv_context": self._get_cv_context_for_prompt()
        })

    async def _handle_career_advice(self, message: str) -> AgentResponse:
        """Handle career advice requests"""
        try:
            prompt = ChatPromptTemplate.from_template(self.CAREER_ADVICE_PROMPT)
            chain = self.llm_service.create_chain(prompt)

            context = self.memory.get_history_text(5)

            response_text = await self.llm_service.invoke_chain(chain, {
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
            prompt = ChatPromptTemplate.from_template("""You are Jarvis, reviewing the user's CV. You are reviewing THEIR CV — never speak as the user or adopt their identity.

## STRICT RULES
- ONLY reference content that actually appears in the CV data below.
- Do NOT invent achievements, metrics, or project details not in the CV.
- If a section is weak or missing, say so directly — don't fill gaps with assumptions.
- Focus on the specific aspect the user asked about.
- Produce ONE focused review — do not generate multiple alternative analyses.

## CV CONTENT
- Summary: {cv_summary}
- Skills: {skills}
- Number of experiences: {experience_count}
- Most recent role: {recent_role}
- Education: {education}

## AI-GENERATED RECOMMENDATIONS (if available)
{recommendations}

## USER'S REQUEST
{question}

Review the specific aspect they asked about, citing actual CV content. Suggest concrete improvements.""")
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
        # Application tracking is not yet connected to a real data source.
        # Return an honest response instead of fabricating mock applications.
        return AgentResponse(
            message="I don't currently have access to your application tracking data. To check application statuses, please visit your **Dashboard**.\n\nIn the meantime, I can help you with:\n- Tips on following up with employers\n- Preparing for upcoming interviews\n- Researching companies you've applied to",
            suggestions=[
                "Tips for following up",
                "Help me prepare for an interview",
                "Research a company",
                "Improve my CV"
            ]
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

            response_text = await self.llm_service.invoke_chain(chain, {
                "history": self.memory.get_history_text(5),
                "message": message,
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
        """Build a minimal user profile for agent context.

        IMPORTANT: Excludes PII (name, email) to prevent the LLM from
        adopting the user's persona and speaking AS them instead of TO them.
        CV data is provided separately via _get_cv_context_for_prompt().
        """
        profile = {}

        # Only include experience-level summary — no PII
        if self._cv_available and self.cv_data and self.cv_data.get("_has_content"):
            profile["experience_years"] = self._calculate_experience_years()

            experiences = self.cv_data.get("experiences", [])
            if experiences:
                current_exp = next((e for e in experiences if e.get("isCurrent")), None)
                if current_exp:
                    profile["current_role"] = current_exp.get("title")
                elif experiences:
                    profile["most_recent_role"] = experiences[0].get("title")

            contact = self.cv_data.get("contact", {})
            if contact and contact.get("location"):
                profile["location"] = contact.get("location")
        elif self.cv_data and self.cv_data.get("id"):
            profile["cv_status"] = "exists_but_not_accessible"
        else:
            profile["cv_status"] = "not_uploaded"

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
