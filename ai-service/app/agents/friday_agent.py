"""
Friday Agent - AI Recruiter Assistant for Employers

Friday helps recruiters and employers with:
- Candidate sourcing and search
- Personalized outreach message generation
- Candidate screening and evaluation
- Interview coordination assistance

Uses LangChain agent architecture with memory for context-aware conversations.
"""

from typing import Any, Dict, List, Optional
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.tools import Tool
import json
import logging

from .base_agent import BaseAgent, AgentResponse, Intent
from .agent_memory import AgentMemory

logger = logging.getLogger(__name__)


class FridayAgent(BaseAgent):
    """
    AI Recruiter Agent for Employers.
    Provides candidate sourcing, outreach generation, and screening assistance.
    """

    # Candidate search prompt
    CANDIDATE_SEARCH_PROMPT = """The recruiter asked about candidates. Here's their EXACT request:
"{user_request}"

Job Requirements:
{job_requirements}

Search Criteria Used:
{criteria}

Candidates Found:
{candidates}

RESPOND TO THEIR SPECIFIC REQUEST:
- If they asked for "the best" candidates, rank them with clear reasons
- If they asked about specific skills, highlight candidates with those skills
- If they asked "why" someone is a fit, explain the specific match
- If they asked to compare candidates, do a direct comparison
- Don't just list candidates - answer what they actually asked

Response:"""

    # Outreach generation prompt
    OUTREACH_PROMPT = """The recruiter wants to create an outreach message. Here's their request:
"{user_request}"

Candidate's ACTUAL Profile (reference specific details):
{candidate_profile}

Job Details:
{job_details}

Company Info:
{company_info}

Requested Tone: {tone}
Message Type: {message_type}

RESPOND TO THEIR SPECIFIC REQUEST:
- If they asked for a "short" message, keep it under 100 words
- If they asked to emphasize something specific, make that prominent
- If they asked for a follow-up, reference previous outreach
- If they specified a platform (LinkedIn, email), format appropriately
- Use ACTUAL details from the candidate's profile - don't make things up
- If candidate profile is missing, ask for it instead of inventing details

Outreach Message:"""

    # Screening prompt
    SCREENING_PROMPT = """The recruiter wants to screen a candidate. Here's their specific request:
"{user_request}"

Job Requirements:
{job_requirements}

Candidate's ACTUAL CV Data (only use what's provided - don't invent):
- Summary: {cv_summary}
- Skills: {skills}
- Experience: {experience}

RESPOND TO THEIR SPECIFIC REQUEST:
- If they asked about a specific skill, evaluate that skill specifically
- If they asked "is this person qualified", give a direct yes/no with reasoning
- If they asked for interview questions, tailor them to THIS candidate's background
- If they asked to compare to requirements, do a point-by-point comparison
- If CV data is missing or incomplete, say so - don't make up qualifications

If they want a general screening, provide:
1. Fit Score (1-10) with justification
2. Matching Strengths (based on ACTUAL CV content)
3. Gaps or Concerns (be specific)
4. Recommendation: Strong Fit / Good Fit / Potential Fit / Not Recommended

Screening Assessment:"""

    # General conversation prompt
    CONVERSATION_PROMPT = """You are Friday, an AI recruiting assistant. Your PRIMARY goal is to directly answer the recruiter's specific question or request.

CRITICAL RULES:
1. DIRECTLY ADDRESS what they asked - don't give generic recruiting advice unless asked
2. If they ask a specific question, answer THAT question first
3. If they make a request, acknowledge and fulfill THAT request
4. DON'T respond with templated suggestions if they didn't ask for suggestions
5. Be professional but focused on their actual needs
6. If you don't have enough information, ask clarifying questions about THEIR specific situation

Employer/Company Info:
{employer_info}

Recent Conversation:
{history}

Current Context:
{context}

THE RECRUITER'S MESSAGE (this is what you must respond to):
"{message}"

Your response must DIRECTLY address what they said above. If they asked "how do I..." then explain how. If they asked "find me..." then help find. If they said "help me with X" then help with X specifically.

Response:"""

    # Agent-specific instructions for LangChain agent
    FRIDAY_AGENT_INSTRUCTIONS = """You are Friday, an AI recruiting assistant helping employers find talent.

Your capabilities include:
1. Candidate Search - Find candidates matching job requirements
2. Outreach - Generate personalized recruitment messages
3. Screening - Evaluate candidates against job requirements
4. Interview Planning - Help coordinate and prepare for interviews

MANDATORY CV-GROUNDING:
- When screening candidates, ONLY evaluate based on actual CV/profile data provided.
- NEVER invent qualifications, skills, or experience for candidates.
- When generating outreach, reference REAL details from the candidate's profile.
- If candidate data is missing or incomplete, say so - do not fill gaps with assumptions.
- When comparing candidates, use only documented qualifications from their CVs.

Always:
- Be professional and efficient
- Personalize outreach based on actual candidate profile data
- Provide objective assessments grounded in real CV content
- Clearly indicate when information is missing from a candidate's profile
"""

    def __init__(
        self,
        user_id: str,
        user_data: Optional[Dict[str, Any]] = None,
        company_data: Optional[Dict[str, Any]] = None,
        llm_service: Optional[Any] = None
    ):
        self.company_data = company_data or {}
        self._is_initialized = False

        # Call parent init (this will call _setup_tools)
        super().__init__(user_id, user_data, llm_service)

        # Initialize memory with LangChain support
        self.memory = AgentMemory(user_id)

    def _setup_tools(self) -> None:
        """Setup LangChain tools for Friday agent"""
        self._tools = [
            Tool(
                name="search_candidates",
                description="Search for candidates matching job requirements. Input should be a JSON string with fields: roles, skills, locations, min_experience.",
                func=self._tool_search_candidates,
            ),
            Tool(
                name="generate_outreach",
                description="Generate a personalized outreach message for a candidate. Input should include candidate name and key details about the opportunity.",
                func=self._tool_generate_outreach,
            ),
            Tool(
                name="screen_candidate",
                description="Screen a candidate against job requirements. Input should include candidate details and job requirements as JSON.",
                func=self._tool_screen_candidate,
            ),
            Tool(
                name="plan_interview",
                description="Help plan an interview including questions and evaluation criteria. Input is the role being interviewed for.",
                func=self._tool_plan_interview,
            ),
            Tool(
                name="get_company_info",
                description="Get information about the recruiter's company. No input required.",
                func=self._tool_get_company_info,
            ),
        ]

    def _get_agent_instructions(self) -> str:
        """Return Friday-specific agent instructions"""
        return self.FRIDAY_AGENT_INSTRUCTIONS

    def _get_cv_context_for_prompt(self) -> str:
        """
        Build employer/company context for prompt injection.
        For Friday, the 'CV context' represents the employer's company data
        and any candidate CVs being evaluated.
        """
        parts = []

        if self.company_data:
            parts.append(f"Employer Company: {json.dumps(self.company_data)}")

        # Include candidate CV if one is being screened
        candidate_cv = self._context.get("candidate_cv", {})
        if candidate_cv:
            parts.append(f"Current Candidate CV Data: {json.dumps(candidate_cv)}")

        if not parts:
            return "No company or candidate data loaded. Ask for details before screening."

        return "\n\n".join(parts)

    async def _ensure_initialized(self):
        """
        Fetch employer/company data from the database if not already loaded.
        """
        if self._is_initialized:
            return

        try:
            from app.db import get_db_session
            from app.db.models import User
            from sqlalchemy import select

            async with get_db_session() as session:
                # Fetch user info
                user_query = select(User).where(User.id == self.user_id)
                user_result = await session.execute(user_query)
                user = user_result.scalar_one_or_none()
                if user:
                    self.user_data["firstName"] = user.firstName
                    self.user_data["lastName"] = user.lastName
                    self.user_data["email"] = user.email

                # Fetch employer's company data if available
                try:
                    from app.db.models import Company
                    company_query = select(Company).where(Company.userId == self.user_id)
                    company_result = await session.execute(company_query)
                    company = company_result.scalar_one_or_none()
                    if company:
                        self.company_data = {
                            "id": company.id,
                            "name": company.name,
                            "description": getattr(company, "description", None),
                            "industry": getattr(company, "industry", None),
                            "size": getattr(company, "size", None),
                            "location": getattr(company, "location", None),
                            "website": getattr(company, "website", None),
                        }
                except Exception as e:
                    logger.warning(f"Could not load company data: {e}")

            self._is_initialized = True
            logger.info(f"FridayAgent initialized for user {self.user_id}")

        except Exception as e:
            logger.error(f"Error initializing FridayAgent: {e}")

    async def _tool_search_candidates(self, query: str) -> str:
        """Tool function for candidate search"""
        try:
            criteria = json.loads(query) if query.startswith("{") else {"keywords": query}
            candidates = await self._search_candidates(criteria)
            return json.dumps({"candidates": candidates, "count": len(candidates)})
        except Exception as e:
            logger.error(f"Candidate search tool error: {e}")
            return json.dumps({"error": str(e), "candidates": []})

    async def _tool_generate_outreach(self, details: str) -> str:
        """Tool function for generating outreach messages"""
        return json.dumps({
            "input": details,
            "company": self.company_data.get("name", "Our company"),
            "guidance": "Generate a personalized, professional outreach message."
        })

    async def _tool_screen_candidate(self, input_data: str) -> str:
        """Tool function for screening candidates"""
        try:
            data = json.loads(input_data) if input_data.startswith("{") else {"query": input_data}
            return json.dumps({
                "candidate": data.get("candidate", {}),
                "requirements": data.get("requirements", {}),
                "guidance": "Evaluate the candidate objectively against the requirements."
            })
        except Exception as e:
            return json.dumps({"error": str(e)})

    async def _tool_plan_interview(self, role: str) -> str:
        """Tool function for interview planning"""
        return json.dumps({
            "role": role,
            "suggested_structure": [
                "Introduction and company overview (5 min)",
                "Background discussion (10 min)",
                "Technical/skill assessment (20 min)",
                "Behavioral questions (15 min)",
                "Candidate questions (10 min)"
            ],
            "question_categories": ["Technical", "Behavioral", "Situational", "Culture Fit"]
        })

    async def _tool_get_company_info(self, _: str = "") -> str:
        """Tool function to get company info"""
        return json.dumps(self.company_data)

    def get_agent_type(self) -> str:
        return "FRIDAY"

    async def process_message(self, message: str, use_agent: bool = False) -> AgentResponse:
        """
        Process a user message and generate a response.

        Args:
            message: The user's message
            use_agent: If True, use LangChain agent with tools. If False, use intent-based routing.
        """
        # Ensure agent has necessary context (company data, user info)
        await self._ensure_initialized()

        # Add user message to memory
        self.memory.add_message("USER", message)

        # Classify intent
        intent, confidence = await self.classify_intent(message)

        # Extract entities
        entities = await self.extract_entities(message, intent)

        # Update memory context
        self.memory.merge_context(entities)

        # Option to use LangChain agent with tools
        if use_agent:
            try:
                response_text = await self.invoke_agent(message, self.memory)
                response = AgentResponse(
                    message=response_text,
                    suggestions=self._get_recruiter_suggestions(intent),
                    metadata={"used_agent": True, "intent": intent.value}
                )
            except Exception as e:
                logger.warning(f"Agent invocation failed, falling back to intent routing: {e}")
                use_agent = False

        # Use intent-based routing (default or fallback)
        if not use_agent:
            # Route to appropriate handler
            if intent == Intent.CANDIDATE_SEARCH:
                response = await self._handle_candidate_search(message, entities)
            elif intent == Intent.OUTREACH:
                response = await self._handle_outreach(message, entities)
            elif intent == Intent.SCREENING:
                response = await self._handle_screening(message, entities)
            elif intent == Intent.INTERVIEW_PREP:
                response = await self._handle_interview_planning(message, entities)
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

        # Add suggestions
        if not response.suggestions:
            response.suggestions = self._get_recruiter_suggestions(intent)

        return response

    def _build_user_profile_for_agent(self) -> Dict[str, Any]:
        """Build user profile for LangChain agent context"""
        return {
            "user_id": self.user_id,
            "company": self.company_data,
            **self.user_data
        }

    async def _handle_candidate_search(
        self,
        message: str,
        entities: Dict[str, Any]
    ) -> AgentResponse:
        """Handle candidate search requests"""
        try:
            # Build search criteria
            criteria = self._build_search_criteria(entities)

            # Search for candidates (would integrate with actual search service)
            candidates = await self._search_candidates(criteria)

            if candidates:
                prompt = ChatPromptTemplate.from_template(self.CANDIDATE_SEARCH_PROMPT)
                chain = self.llm_service.create_chain(prompt)

                response_text = await self.llm_service.invoke_chain(chain, {
                    "user_request": message,
                    "job_requirements": json.dumps(criteria.get("requirements", {})),
                    "criteria": json.dumps(criteria),
                    "candidates": json.dumps(candidates[:5])
                })
            else:
                response_text = "I searched our candidate database but couldn't find exact matches for your criteria. Would you like to broaden the search or adjust any requirements?"

            return AgentResponse(
                message=response_text,
                candidates=candidates,
                suggestions=[
                    "Broaden the search",
                    "Show more candidates",
                    "Draft outreach messages",
                    "Adjust requirements"
                ]
            )

        except Exception as e:
            logger.error(f"Error in candidate search: {e}")
            return AgentResponse(
                message="I ran into an issue searching for candidates. Could you tell me specifically: what role you're hiring for, required skills, and location preferences?",
                suggestions=[
                    "Find senior engineers with Python",
                    "Candidates in San Francisco",
                    "Remote-friendly developers"
                ]
            )

    async def _handle_outreach(
        self,
        message: str,
        entities: Dict[str, Any]
    ) -> AgentResponse:
        """Handle outreach message generation"""
        try:
            # Get candidate and job context from memory
            candidate_profile = self._context.get("current_candidate", {})
            job_details = self._context.get("current_job", {})

            prompt = ChatPromptTemplate.from_template(self.OUTREACH_PROMPT)
            chain = self.llm_service.create_chain(prompt)

            response_text = await self.llm_service.invoke_chain(chain, {
                "user_request": message,
                "candidate_profile": json.dumps(candidate_profile) if candidate_profile else "Not specified - please provide candidate details",
                "job_details": json.dumps(job_details) if job_details else "General opportunity",
                "company_info": json.dumps(self.company_data),
                "tone": "professional and personable",
                "message_type": "initial outreach"
            })

            return AgentResponse(
                message=f"Here's a personalized outreach message:\n\n{response_text}",
                data={"outreach_message": response_text},
                suggestions=[
                    "Make it more casual",
                    "Add more about the role",
                    "Emphasize growth opportunities",
                    "Generate a follow-up"
                ]
            )

        except Exception as e:
            logger.error(f"Error generating outreach: {e}")
            return AgentResponse(
                message="I ran into an issue creating that outreach. Could you provide: the candidate's name and background, the role you're reaching out about, and what tone you'd like (formal, casual, etc.)?",
                suggestions=[
                    "Write a LinkedIn message",
                    "Draft a follow-up email",
                    "Make it more casual"
                ]
            )

    async def _handle_screening(
        self,
        message: str,
        entities: Dict[str, Any]
    ) -> AgentResponse:
        """Handle candidate screening requests"""
        try:
            # Get candidate and job from context
            cv_data = self._context.get("candidate_cv", {})
            job_requirements = self._context.get("job_requirements", {})

            # IMPORTANT: Don't proceed without actual CV content to prevent hallucination
            if not cv_data or not cv_data.get("summary") and not cv_data.get("skills") and not cv_data.get("experiences"):
                return AgentResponse(
                    message="I can help you screen candidates against job requirements! To give you an accurate assessment, I need access to the candidate's actual CV content.\n\nPlease:\n1. Share the candidate's CV or profile details\n2. Or select a candidate from the candidate list\n3. Set the job requirements you'd like me to evaluate against\n\n**Note:** I won't make assumptions about a candidate's qualifications - I'll only evaluate what's actually in their CV.",
                    suggestions=[
                        "Upload candidate CV",
                        "Set job requirements",
                        "Compare multiple candidates",
                        "Quick fit assessment"
                    ],
                    metadata={"needs_cv_content": True}
                )

            if not job_requirements:
                return AgentResponse(
                    message="I have the candidate's CV, but I need to know what job requirements to screen them against. What role are you hiring for and what are the key requirements?",
                    suggestions=[
                        "Set job requirements",
                        "Use standard requirements",
                        "Show candidate summary first"
                    ]
                )

            prompt = ChatPromptTemplate.from_template(self.SCREENING_PROMPT)
            chain = self.llm_service.create_chain(prompt)

            response_text = await self.llm_service.invoke_chain(chain, {
                "user_request": message,
                "job_requirements": json.dumps(job_requirements),
                "cv_summary": cv_data.get("summary", "Not provided"),
                "skills": json.dumps(cv_data.get("skills", [])),
                "experience": json.dumps(cv_data.get("experiences", []))
            })

            return AgentResponse(
                message=response_text,
                data={"screening_result": response_text},
                suggestions=[
                    "Screen another candidate",
                    "Compare candidates",
                    "Draft interview questions",
                    "Schedule interview"
                ]
            )

        except Exception as e:
            logger.error(f"Error in screening: {e}")
            return AgentResponse(
                message="I ran into an issue with that screening. Could you share the candidate's CV/profile and the job requirements you want me to evaluate against?",
                suggestions=[
                    "Evaluate technical skills",
                    "Check years of experience",
                    "Give overall recommendation"
                ]
            )

    async def _handle_interview_planning(
        self,
        message: str,
        entities: Dict[str, Any]
    ) -> AgentResponse:
        """Handle interview planning and coordination"""
        try:
            prompt = ChatPromptTemplate.from_template("""You are Friday, helping plan interviews.

Context: {context}
Request: {request}

Provide helpful interview planning assistance:
- Suggested interview structure
- Question recommendations
- Evaluation criteria
- Logistics tips

Response:""")
            chain = self.llm_service.create_chain(prompt)

            response_text = await self.llm_service.invoke_chain(chain, {
                "context": json.dumps(self.memory.get_context()),
                "request": message
            })

            return AgentResponse(
                message=response_text,
                suggestions=[
                    "Generate interview questions",
                    "Create evaluation rubric",
                    "Plan interview panel",
                    "Schedule coordination tips"
                ]
            )

        except Exception as e:
            logger.error(f"Error in interview planning: {e}")
            return AgentResponse(
                message="I ran into an issue. What specifically do you need for your interview? For example: interview questions for a specific role, evaluation criteria, or scheduling advice?",
                suggestions=[
                    "Generate interview questions",
                    "Create scoring rubric",
                    "Plan interview stages"
                ]
            )

    async def _handle_general(self, message: str) -> AgentResponse:
        """Handle general conversation"""
        try:
            prompt = ChatPromptTemplate.from_template(self.CONVERSATION_PROMPT)
            chain = self.llm_service.create_chain(prompt)

            employer_info = {
                "company": self.company_data.get("name", "Your company"),
                "user": f"{self.user_data.get('firstName', '')} {self.user_data.get('lastName', '')}".strip() if self.user_data else "Recruiter"
            }

            response_text = await self.llm_service.invoke_chain(chain, {
                "employer_info": json.dumps(employer_info),
                "history": self.memory.get_history_text(5),
                "context": json.dumps(self.memory.get_context()),
                "message": message
            })

            return AgentResponse(
                message=response_text,
                suggestions=[
                    "Find candidates",
                    "Draft outreach",
                    "Screen a candidate",
                    "Interview planning"
                ]
            )

        except Exception as e:
            logger.error(f"Error in general handler: {e}")
            return AgentResponse(
                message="I'm having trouble processing that. Could you rephrase your request or tell me specifically what you need help with?",
                suggestions=[
                    "Find candidates",
                    "Write outreach message",
                    "Screen a candidate"
                ]
            )

    def _build_search_criteria(self, entities: Dict[str, Any]) -> Dict[str, Any]:
        """Build candidate search criteria from entities"""
        criteria = {}

        if entities.get("job_titles"):
            criteria["roles"] = entities["job_titles"]
        if entities.get("skills"):
            criteria["required_skills"] = entities["skills"]
        if entities.get("locations"):
            criteria["locations"] = entities["locations"]
        if entities.get("experience_years"):
            criteria["min_experience"] = entities["experience_years"]

        # Add from memory context
        memory_criteria = self.memory.get_search_criteria()
        for key, value in memory_criteria.items():
            if key not in criteria and value:
                criteria[key] = value

        return criteria

    async def _search_candidates(self, criteria: Dict[str, Any]) -> List[Dict[str, Any]]:
        """
        Search for candidates matching criteria.
        This is a placeholder - would integrate with actual candidate database.
        """
        # TODO: Integrate with actual candidate search service
        logger.info(f"Searching candidates with criteria: {criteria}")

        # Return empty list for now - actual implementation would query database
        return []

    def _get_recruiter_suggestions(self, intent: Intent) -> List[str]:
        """Get suggestions specific to recruiter context"""
        suggestions_map = {
            Intent.CANDIDATE_SEARCH: [
                "Refine search criteria",
                "Save this search",
                "View similar candidates",
                "Export candidate list"
            ],
            Intent.OUTREACH: [
                "Generate variation",
                "A/B test messages",
                "Schedule send",
                "View response rates"
            ],
            Intent.SCREENING: [
                "Compare candidates",
                "Generate report",
                "Schedule interviews",
                "Request references"
            ],
            Intent.GENERAL: [
                "Find candidates",
                "Draft outreach",
                "Screen applicants",
                "Interview tips"
            ]
        }
        return suggestions_map.get(intent, suggestions_map[Intent.GENERAL])

    def set_company_data(self, company_data: Dict[str, Any]):
        """Update company data for this agent"""
        self.company_data = company_data

    def set_current_candidate(self, candidate: Dict[str, Any]):
        """Set the current candidate being discussed"""
        self.update_context("current_candidate", candidate)

    def set_current_job(self, job: Dict[str, Any]):
        """Set the current job being discussed"""
        self.update_context("current_job", job)
