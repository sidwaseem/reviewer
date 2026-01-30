"""
Jill Agent - AI Recruiter Assistant for Employers

Jill helps recruiters and employers with:
- Candidate sourcing and search
- Personalized outreach message generation
- Candidate screening and evaluation
- Interview coordination assistance
"""

from typing import Any, Dict, List, Optional
from langchain_core.prompts import ChatPromptTemplate
import json
import logging

from .base_agent import BaseAgent, AgentResponse, Intent
from .agent_memory import AgentMemory

logger = logging.getLogger(__name__)


class JillAgent(BaseAgent):
    """
    AI Recruiter Agent for Employers.
    Provides candidate sourcing, outreach generation, and screening assistance.
    """

    # Candidate search prompt
    CANDIDATE_SEARCH_PROMPT = """You are Jill, an AI recruiting assistant helping find candidates.

Job Requirements:
{job_requirements}

Search Criteria:
{criteria}

Candidates Found:
{candidates}

Summarize the top candidates conversationally:
1. Why each candidate is a good match
2. Key strengths they bring
3. Any areas where they might need development

Be professional and objective. Highlight the best fits first.

Response:"""

    # Outreach generation prompt
    OUTREACH_PROMPT = """You are Jill, generating a personalized outreach message to a potential candidate.

Candidate Profile:
{candidate_profile}

Job Details:
{job_details}

Company Info:
{company_info}

Tone: {tone}
Message Type: {message_type}

Write a compelling, personalized outreach message that:
1. Addresses them by name
2. References specific aspects of their background
3. Explains why they're a great fit for the role
4. Highlights compelling aspects of the opportunity
5. Includes a clear call to action

Keep it concise (under 200 words) and genuine - avoid sounding like a template.

Outreach Message:"""

    # Screening prompt
    SCREENING_PROMPT = """You are Jill, screening a candidate against job requirements.

Job Requirements:
{job_requirements}

Candidate CV Summary:
{cv_summary}

Candidate Skills:
{skills}

Candidate Experience:
{experience}

Evaluate this candidate and provide:
1. Overall fit score (1-10)
2. Key strengths that match the role
3. Potential gaps or concerns
4. Recommended interview questions
5. Summary recommendation (Strong Fit, Good Fit, Potential Fit, Not Recommended)

Be thorough but concise.

Screening Assessment:"""

    # General conversation prompt
    CONVERSATION_PROMPT = """You are Jill, an AI recruiting assistant helping employers find great talent.

You are professional, efficient, and knowledgeable about hiring best practices.
Your goal is to help employers find and attract the best candidates for their roles.

Company/Employer Info:
{employer_info}

Conversation History:
{history}

Current Context:
{context}

User Message: {message}

Respond helpfully as Jill, a recruiting expert:"""

    def __init__(
        self,
        user_id: str,
        user_data: Optional[Dict[str, Any]] = None,
        company_data: Optional[Dict[str, Any]] = None,
        llm_service: Optional[Any] = None
    ):
        super().__init__(user_id, user_data, llm_service)
        self.company_data = company_data or {}
        self.memory = AgentMemory(user_id)

    def get_agent_type(self) -> str:
        return "JILL"

    async def process_message(self, message: str) -> AgentResponse:
        """Process a user message and generate a response"""
        # Add user message to memory
        self.memory.add_message("USER", message)

        # Classify intent
        intent, confidence = await self.classify_intent(message)

        # Extract entities
        entities = await self.extract_entities(message, intent)

        # Update memory context
        self.memory.merge_context(entities)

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
                message="I'd be happy to help you find candidates! What role are you hiring for, and what are the key skills you're looking for?",
                suggestions=[
                    "Software engineers",
                    "Product managers",
                    "Data scientists",
                    "Marketing specialists"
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
                message="I can help you craft outreach messages! First, tell me about the candidate you want to reach out to and the role you're hiring for.",
                suggestions=[
                    "Draft initial outreach",
                    "Write a follow-up",
                    "InMail message",
                    "Email introduction"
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

            if not cv_data and not job_requirements:
                return AgentResponse(
                    message="I can help you screen candidates against job requirements. Please share the candidate's CV or profile along with the job requirements you'd like me to evaluate against.",
                    suggestions=[
                        "Upload candidate CV",
                        "Set job requirements",
                        "Compare multiple candidates",
                        "Quick fit assessment"
                    ]
                )

            prompt = ChatPromptTemplate.from_template(self.SCREENING_PROMPT)
            chain = self.llm_service.create_chain(prompt)

            response_text = await self.llm_service.invoke_chain(chain, {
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
                message="Let me help you screen this candidate. What specific requirements should I evaluate them against?",
                suggestions=[
                    "Technical skills",
                    "Experience level",
                    "Cultural fit",
                    "Overall assessment"
                ]
            )

    async def _handle_interview_planning(
        self,
        message: str,
        entities: Dict[str, Any]
    ) -> AgentResponse:
        """Handle interview planning and coordination"""
        try:
            prompt = ChatPromptTemplate.from_template("""You are Jill, helping plan interviews.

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
                message="I can help you plan effective interviews! What role are you interviewing for, and what aspects would you like to focus on?",
                suggestions=[
                    "Technical interview",
                    "Behavioral interview",
                    "Culture fit assessment",
                    "Panel interview structure"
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
                message="Hi! I'm Jill, your AI recruiting assistant. I can help you find candidates, draft outreach messages, screen applicants, and plan interviews. What would you like to work on?",
                suggestions=[
                    "Source candidates",
                    "Write outreach",
                    "Screen applicants",
                    "Plan interviews"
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
