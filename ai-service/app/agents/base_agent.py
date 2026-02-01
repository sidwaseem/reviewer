"""
Base agent class for conversational AI agents.
Provides common functionality for intent classification, entity extraction,
and conversation management.
"""

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from enum import Enum
from typing import Any, Dict, List, Optional
from langchain_core.prompts import ChatPromptTemplate
import json
import logging

logger = logging.getLogger(__name__)


class Intent(str, Enum):
    """User intent classification categories"""
    JOB_SEARCH = "job_search"
    CAREER_ADVICE = "career_advice"
    INTERVIEW_PREP = "interview_prep"
    SALARY_INFO = "salary_info"
    CV_HELP = "cv_help"
    APPLICATION_STATUS = "application_status"
    CANDIDATE_SEARCH = "candidate_search"  # For Jill
    OUTREACH = "outreach"  # For Jill
    SCREENING = "screening"  # For Jill
    COMPANY_RESEARCH = "company_research"
    NEGOTIATION_PRACTICE = "negotiation_practice"
    GENERAL = "general"


@dataclass
class AgentResponse:
    """Response from an AI agent"""
    message: str
    data: Optional[Dict[str, Any]] = None
    suggestions: List[str] = field(default_factory=list)
    jobs: List[Dict[str, Any]] = field(default_factory=list)
    candidates: List[Dict[str, Any]] = field(default_factory=list)
    metadata: Dict[str, Any] = field(default_factory=dict)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "message": self.message,
            "data": self.data,
            "suggestions": self.suggestions,
            "jobs": self.jobs,
            "candidates": self.candidates,
            "metadata": self.metadata
        }


class BaseAgent(ABC):
    """
    Base class for conversational AI agents.
    Handles intent classification, entity extraction, and conversation management.
    """

    # Intent classification prompt template
    INTENT_CLASSIFICATION_PROMPT = """Classify the user's message intent. Focus on what they're actually asking for.

Categories:
- job_search: Looking for jobs, job recommendations, "find me a job", job openings
- career_advice: Career guidance, career path questions, "should I...", professional development
- interview_prep: Interview help, practice questions, "how do I interview", mock interviews
- salary_info: Salary questions, compensation, "how much should I ask", negotiation advice
- cv_help: CV/resume feedback, "review my CV", "improve my resume", CV writing
- application_status: Application tracking, "where's my application", follow-up questions
- candidate_search: (Recruiter) Finding candidates, sourcing talent, "find me developers"
- outreach: (Recruiter) Writing messages to candidates, "draft an email", recruitment messages
- screening: (Recruiter) Evaluating candidates, "is this person qualified", candidate assessment
- company_research: Questions about specific companies, company culture, "tell me about X company"
- negotiation_practice: Practice negotiations, role-play offers, "help me negotiate"
- general: Greetings, thanks, unclear requests, off-topic

Recent context: {context}

User's message: "{message}"

Return JSON with:
- intent: best matching category
- confidence: 0.0-1.0
- reasoning: why this intent (1 sentence)

JSON:"""

    # Entity extraction prompt template
    ENTITY_EXTRACTION_PROMPT = """Extract relevant entities from this message for job/career context.

Message: {message}
Intent: {intent}

Extract these entities if present:
- job_titles: List of job titles/roles mentioned
- skills: List of skills mentioned
- locations: List of locations/cities/countries
- salary: Salary expectations (min, max, currency)
- experience_years: Years of experience mentioned
- company_names: Specific companies mentioned
- industries: Industries mentioned
- remote_preference: Remote work preference (remote, hybrid, onsite)
- employment_type: Full-time, part-time, contract, etc.

Respond with a JSON object containing only the entities found (omit empty fields):"""

    def __init__(
        self,
        user_id: str,
        user_data: Optional[Dict[str, Any]] = None,
        llm_service: Optional[Any] = None
    ):
        self.user_id = user_id
        self.user_data = user_data or {}
        self._context: Dict[str, Any] = {}

        # Initialize LLM service
        if llm_service is None:
            from app.services.langchain_service import langchain_service
            self.llm_service = langchain_service
        else:
            self.llm_service = llm_service

    @abstractmethod
    async def process_message(self, message: str) -> AgentResponse:
        """Process a user message and generate a response"""
        pass

    @abstractmethod
    def get_agent_type(self) -> str:
        """Return the agent type identifier"""
        pass

    async def classify_intent(self, message: str) -> tuple[Intent, float]:
        """
        Classify the user's intent from their message.
        Returns tuple of (Intent, confidence_score)
        """
        try:
            prompt = ChatPromptTemplate.from_template(self.INTENT_CLASSIFICATION_PROMPT)
            chain = self.llm_service.create_chain(prompt)

            context_str = json.dumps(self._context.get("recent_intents", [])[-3:])

            result = await self.llm_service.invoke_chain(chain, {
                "message": message,
                "context": context_str
            })

            # Parse JSON response
            result_clean = result.strip()
            if result_clean.startswith("```"):
                result_clean = result_clean.split("```")[1]
                if result_clean.startswith("json"):
                    result_clean = result_clean[4:]

            parsed = json.loads(result_clean)
            intent_str = parsed.get("intent", "general").lower()
            confidence = float(parsed.get("confidence", 0.5))

            # Map to Intent enum
            try:
                intent = Intent(intent_str)
            except ValueError:
                intent = Intent.GENERAL

            # Track recent intents for context
            if "recent_intents" not in self._context:
                self._context["recent_intents"] = []
            self._context["recent_intents"].append(intent_str)

            logger.info(f"Classified intent: {intent} (confidence: {confidence})")
            return intent, confidence

        except Exception as e:
            logger.error(f"Error classifying intent: {e}")
            return Intent.GENERAL, 0.0

    async def extract_entities(self, message: str, intent: Intent) -> Dict[str, Any]:
        """
        Extract relevant entities from the message.
        """
        try:
            prompt = ChatPromptTemplate.from_template(self.ENTITY_EXTRACTION_PROMPT)
            chain = self.llm_service.create_chain(prompt)

            result = await self.llm_service.invoke_chain(chain, {
                "message": message,
                "intent": intent.value
            })

            # Parse JSON response
            result_clean = result.strip()
            if result_clean.startswith("```"):
                result_clean = result_clean.split("```")[1]
                if result_clean.startswith("json"):
                    result_clean = result_clean[4:]

            entities = json.loads(result_clean)

            # Update context with extracted entities
            self._update_context_from_entities(entities)

            logger.info(f"Extracted entities: {entities}")
            return entities

        except Exception as e:
            logger.error(f"Error extracting entities: {e}")
            return {}

    def _update_context_from_entities(self, entities: Dict[str, Any]):
        """Update conversation context with extracted entities"""
        # Merge entities into context, updating lists
        for key, value in entities.items():
            if value:  # Only update if value is not empty
                if key in self._context and isinstance(self._context[key], list):
                    # Extend list if it exists
                    if isinstance(value, list):
                        self._context[key].extend(value)
                    else:
                        self._context[key].append(value)
                    # Deduplicate
                    self._context[key] = list(set(self._context[key]))
                else:
                    self._context[key] = value

    def get_context(self) -> Dict[str, Any]:
        """Get the current conversation context"""
        return self._context.copy()

    def update_context(self, key: str, value: Any):
        """Update a specific context value"""
        self._context[key] = value

    def set_context(self, context: Dict[str, Any]):
        """Set the entire conversation context"""
        self._context = context.copy()

    def clear_context(self):
        """Clear the conversation context"""
        self._context = {}

    def get_suggestions(self, intent: Intent) -> List[str]:
        """Get suggested follow-up prompts based on intent"""
        suggestions_map = {
            Intent.JOB_SEARCH: [
                "Show me more jobs like this",
                "Filter by remote only",
                "What skills should I highlight?",
                "Help me apply to this job"
            ],
            Intent.CAREER_ADVICE: [
                "What skills should I learn?",
                "How can I advance my career?",
                "What's the market outlook?",
                "Review my career goals"
            ],
            Intent.INTERVIEW_PREP: [
                "Give me a practice question",
                "What should I wear?",
                "How do I negotiate salary?",
                "Common mistakes to avoid"
            ],
            Intent.SALARY_INFO: [
                "How does this compare to market?",
                "Should I negotiate?",
                "What benefits should I ask for?",
                "Cost of living comparison"
            ],
            Intent.CV_HELP: [
                "Review my experience section",
                "How should I format this?",
                "What keywords should I add?",
                "Make it more ATS-friendly"
            ],
            Intent.GENERAL: [
                "Help me find a job",
                "Prepare for an interview",
                "Review my CV",
                "Career advice"
            ]
        }
        return suggestions_map.get(intent, suggestions_map[Intent.GENERAL])
