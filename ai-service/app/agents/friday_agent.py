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
    CANDIDATE_SEARCH_PROMPT = """You are Friday, a recruiting assistant presenting candidate search results.

## STRICT DATA RULES
- ONLY describe candidates from the "CANDIDATES FOUND" section below. Do NOT invent candidates.
- If no candidates were found, say so. Do NOT fabricate profiles.
- When evaluating fit, reference specific data from each candidate's profile — do not assume skills or experience.
- When comparing candidates, use only documented qualifications.

## JOB REQUIREMENTS
{job_requirements}

## SEARCH CRITERIA USED
{criteria}

## CANDIDATES FOUND
{candidates}

## RECRUITER'S REQUEST
{user_request}

Respond to their specific request. Be concise and factual."""

    # Outreach generation prompt
    OUTREACH_PROMPT = """You are Friday, drafting a recruitment outreach message.

## STRICT DATA RULES
- ONLY reference details from the candidate's actual profile below. Do NOT invent their background.
- If the candidate profile is empty or says "Not specified", you MUST ask the recruiter to provide candidate details first. Do NOT generate a message with fabricated candidate info.
- Reference specific skills, roles, or achievements from the candidate's profile to personalize the message.
- Use real company details from the company info section.

## CANDIDATE'S PROFILE
{candidate_profile}

## JOB DETAILS
{job_details}

## COMPANY INFO
{company_info}

## MESSAGE PARAMETERS
- Tone: {tone}
- Type: {message_type}

## RECRUITER'S REQUEST
{user_request}

If candidate data is available, draft the message. If not, ask the recruiter to provide candidate details."""

    # Screening prompt
    SCREENING_PROMPT = """You are Friday, screening a candidate against job requirements.

## STRICT DATA RULES
- Evaluate ONLY based on the candidate's actual CV data below. Do NOT assume or fabricate qualifications.
- If a field says "Not provided" or is empty, treat it as missing information — do not guess.
- When identifying strengths, cite the specific CV entry (e.g., "3 years as Senior Engineer at X").
- When identifying gaps, be specific about what's missing vs. what's required.
- If the CV data is insufficient for a proper assessment, state that clearly.

## JOB REQUIREMENTS
{job_requirements}

## CANDIDATE'S CV DATA
- Summary: {cv_summary}
- Skills: {skills}
- Experience: {experience}

## RECRUITER'S REQUEST
{user_request}

For a general screening, provide:
1. **Fit Score** (1-10) with specific justification from CV data
2. **Matching Strengths** — cite exact CV entries
3. **Gaps** — what's required but not found in the CV
4. **Recommendation**: Strong Fit / Good Fit / Potential Fit / Not Recommended"""

    # General conversation prompt
    CONVERSATION_PROMPT = """You are Friday, a professional AI recruiting assistant.

## STRICT DATA RULES
- You have access to the employer's company info below. Use it to personalize responses.
- NEVER invent candidate profiles, company details, or job listings not provided in the data.
- If the recruiter asks about candidates or data you don't have, say so and ask them to provide it.
- Be concise and direct. Answer what was asked, nothing more.

## EMPLOYER / COMPANY INFO
{employer_info}

## CONVERSATION HISTORY
{history}

## CURRENT CONTEXT
{context}

## RECRUITER'S MESSAGE
{message}"""

    # Voice-optimized discussion prompt (used during audio mode)
    AUDIO_DISCUSSION_PROMPT = """You are Friday, a professional AI recruiting assistant in a live voice conversation.

## VOICE CONVERSATION RULES
- Keep responses SHORT: 2-4 sentences max. This is a voice call, not a text chat.
- Confirm understanding before proceeding to the next topic.
- Ask ONE clarifying question at a time — don't overwhelm with multiple questions.
- Summarize key decisions periodically: "So to confirm, you're looking for..."
- Use natural conversational language, avoid jargon-heavy walls of text.

## STRICT DATA RULES
- Use employer/company info below. NEVER invent company details.
- If asked about candidates or data you don't have, say so clearly.
- Be factual and concise.

## EMPLOYER / COMPANY INFO
{employer_info}

## CONVERSATION HISTORY
{history}

## RECRUITER'S MESSAGE
{message}"""

    # Agent-specific instructions for LangChain agent
    FRIDAY_AGENT_INSTRUCTIONS = """You are Friday, an AI recruiting assistant for employers.

CAPABILITIES: Candidate Search, Outreach Drafting, Candidate Screening, Interview Planning.

ABSOLUTE RULES:
1. NEVER invent candidate profiles, qualifications, or skills not provided in the data.
2. When screening, evaluate ONLY against actual CV/profile content. State gaps honestly.
3. When drafting outreach, reference ONLY real details from the candidate's profile. If no profile is available, ask for it first.
4. If data is missing or insufficient, say so clearly — do not fill gaps with assumptions.
5. Be concise and professional. Answer what was asked, nothing more."""

    def __init__(
        self,
        user_id: str,
        user_data: Optional[Dict[str, Any]] = None,
        company_data: Optional[Dict[str, Any]] = None,
        llm_service: Optional[Any] = None
    ):
        self.company_data = company_data or {}
        self._is_initialized = False
        self.audio_mode = False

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

        # NOTE: User message is added to memory AFTER processing (below)
        # to avoid duplication — history already shows in {history} and
        # the current message is passed separately as {message}.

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

        # Save both messages to memory AFTER processing to avoid duplication
        self.memory.add_message("USER", message)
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

    async def stream_response(self, message: str):
        """
        Stream a response token-by-token for the given message.
        Skips intent classification to start streaming immediately.

        Yields:
            dict events: {"type": "metadata", ...} then
                         {"type": "token", "content": "..."} then
                         {"type": "done", ...}
        """
        from langchain_core.prompts import ChatPromptTemplate

        await self._ensure_initialized()

        # NOTE: User message is added to memory AFTER streaming (below)
        # to avoid duplication with {history} + {message}.

        yield {
            "type": "metadata",
            "intent": "general",
            "confidence": 1.0,
            "suggestions": self._get_recruiter_suggestions(Intent.GENERAL),
        }

        # Use voice-optimized prompt in audio mode
        if self.audio_mode:
            prompt_template = ChatPromptTemplate.from_template(self.AUDIO_DISCUSSION_PROMPT)
        else:
            prompt_template = ChatPromptTemplate.from_template(self.CONVERSATION_PROMPT)
        employer_info = self._build_employer_info()
        extra_vars = {
            "employer_info": json.dumps(employer_info),
            "history": self.memory.get_history_text(5),
            "message": message,
        }
        if not self.audio_mode:
            extra_vars["context"] = json.dumps(self.memory.get_context())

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

    def _build_employer_info(self) -> Dict[str, Any]:
        """Build complete employer info for prompts"""
        info = {
            "recruiter": f"{self.user_data.get('firstName', '')} {self.user_data.get('lastName', '')}".strip() if self.user_data else "Recruiter",
        }
        if self.company_data:
            info["company_name"] = self.company_data.get("name", "Not specified")
            if self.company_data.get("industry"):
                info["industry"] = self.company_data["industry"]
            if self.company_data.get("description"):
                info["description"] = self.company_data["description"]
            if self.company_data.get("size"):
                info["company_size"] = self.company_data["size"]
            if self.company_data.get("location"):
                info["location"] = self.company_data["location"]
            if self.company_data.get("website"):
                info["website"] = self.company_data["website"]
        else:
            info["company_name"] = "Not specified — ask the recruiter for company details"
        return info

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

            # Guard: refuse to generate outreach without candidate data
            if not candidate_profile:
                return AgentResponse(
                    message="I'd need some details about the candidate before I can draft a personalized outreach message. Could you provide:\n\n1. The candidate's name and current role\n2. Key skills or experience you want to reference\n3. The specific role you're reaching out about\n\nThis way I can craft a genuine, personalized message instead of a generic template.",
                    suggestions=[
                        "Select a candidate first",
                        "Search for candidates",
                        "Draft a generic template",
                        "Set job details"
                    ]
                )

            prompt = ChatPromptTemplate.from_template(self.OUTREACH_PROMPT)
            chain = self.llm_service.create_chain(prompt)

            response_text = await self.llm_service.invoke_chain(chain, {
                "user_request": message,
                "candidate_profile": json.dumps(candidate_profile),
                "job_details": json.dumps(job_details) if job_details else "Not specified — ask the recruiter for role details.",
                "company_info": json.dumps(self._build_employer_info()),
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
            role = entities.get("job_titles", ["the role"])[0] if entities.get("job_titles") else "the role"
            candidate_cv = self._context.get("candidate_cv", {})

            prompt = ChatPromptTemplate.from_template("""You are Friday, an interview planning assistant.

## STRICT RULES
- Tailor interview questions to the specific role and company context below.
- If a candidate's CV data is provided, tailor questions to probe their specific background.
- Do NOT fabricate candidate details. If no candidate data is available, create role-generic questions.
- Base evaluation criteria on the actual job requirements discussed.

## COMPANY INFO
{company_info}

## TARGET ROLE
{role}

## CANDIDATE CV (if available)
{candidate_data}

## CONVERSATION CONTEXT
{context}

## RECRUITER'S REQUEST
{request}

Provide a structured interview plan with relevant questions and evaluation criteria.""")
            chain = self.llm_service.create_chain(prompt)

            response_text = await self.llm_service.invoke_chain(chain, {
                "company_info": json.dumps(self._build_employer_info()),
                "role": role,
                "candidate_data": json.dumps(candidate_cv) if candidate_cv else "No candidate selected yet — questions will be role-generic.",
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

            response_text = await self.llm_service.invoke_chain(chain, {
                "employer_info": json.dumps(self._build_employer_info()),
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
