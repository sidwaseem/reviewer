"""
Base agent class for conversational AI agents.
Provides common functionality for intent classification, entity extraction,
and conversation management using LangChain agents with memory.
"""

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from enum import Enum
from typing import Any, Dict, List, Optional, Callable

from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
from langchain_core.messages import HumanMessage, AIMessage, SystemMessage
from langchain_core.tools import Tool, StructuredTool
from langchain_core.runnables.history import RunnableWithMessageHistory
import json
import logging

# Handle different LangChain versions for AgentExecutor imports
try:
    # Try langchain_classic first (newer LangChain package split)
    from langchain_classic.agents import AgentExecutor, create_tool_calling_agent
except ImportError:
    try:
        # Fallback to langchain.agents (older versions)
        from langchain.agents import AgentExecutor, create_tool_calling_agent
    except ImportError:
        try:
            # Try langgraph prebuilt
            from langgraph.prebuilt import create_react_agent
            AgentExecutor = None
            create_tool_calling_agent = None
        except ImportError:
            # Final fallback: not available, will use simple chain
            AgentExecutor = None
            create_tool_calling_agent = None
            create_react_agent = None

logger = logging.getLogger(__name__)


class Intent(str, Enum):
    """User intent classification categories"""
    JOB_SEARCH = "job_search"
    CAREER_ADVICE = "career_advice"
    INTERVIEW_PREP = "interview_prep"
    SALARY_INFO = "salary_info"
    CV_HELP = "cv_help"
    APPLICATION_STATUS = "application_status"
    CANDIDATE_SEARCH = "candidate_search"  # For Friday
    OUTREACH = "outreach"  # For Friday
    SCREENING = "screening"  # For Friday
    COMPANY_RESEARCH = "company_research"
    NEGOTIATION_PRACTICE = "negotiation_practice"
    AUDIO_INTERVIEW = "audio_interview"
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
    Handles intent classification, entity extraction, and conversation management
    using LangChain agents with memory support.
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
- audio_interview: Audio/voice interview mode, conducting a live interview, voice assessment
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

    # Base system prompt for LangChain agent
    AGENT_SYSTEM_PROMPT = """You are an AI assistant helping a user. You are talking TO them — never adopt their name, job title, or speak as if you are them.

## ABSOLUTE RULES — NEVER VIOLATE
1. ONLY reference facts present in the user's data below. NEVER invent, assume, or fabricate information.
2. If data is missing or unavailable, say so explicitly. Do NOT fill gaps with assumptions.
3. When making recommendations, cite the specific data entry that supports it.
4. Be concise. Produce ONE focused answer — never generate multiple alternative responses.
5. Use "your experience", "your skills" — NEVER "my experience", "I have".
6. Use available tools when they can provide better answers.

{agent_instructions}

## USER CONTEXT
{user_profile}

## USER'S DATA (this belongs to the person you are helping — not you)
{cv_context}"""

    def __init__(
        self,
        user_id: str,
        user_data: Optional[Dict[str, Any]] = None,
        llm_service: Optional[Any] = None
    ):
        self.user_id = user_id
        self.user_data = user_data or {}
        self._context: Dict[str, Any] = {}
        self._tools: List[Tool] = []
        self._agent_executor = None  # Optional AgentExecutor
        self._agent_with_history: Optional[RunnableWithMessageHistory] = None

        # Initialize LLM service
        if llm_service is None:
            from app.services.langchain_service import langchain_service
            self.llm_service = langchain_service
        else:
            self.llm_service = llm_service

        # Initialize tools (subclasses should override _setup_tools)
        self._setup_tools()

    def _setup_tools(self) -> None:
        """
        Setup tools for the LangChain agent.
        Subclasses should override this to add their specific tools.
        """
        pass

    def _create_tool(
        self,
        name: str,
        description: str,
        func: Callable,
        return_direct: bool = False
    ) -> Tool:
        """Helper to create a tool for the agent"""
        return Tool(
            name=name,
            description=description,
            func=func,
            return_direct=return_direct,
            coroutine=func if hasattr(func, '__await__') or callable(getattr(func, '__call__', None)) else None
        )

    def _get_agent_instructions(self) -> str:
        """
        Get agent-specific instructions. Subclasses should override.
        """
        return ""

    def _build_agent_executor(self, memory: "AgentMemory"):
        """
        Build a LangChain agent executor with memory.
        Returns None if AgentExecutor is not available.
        """
        from .agent_memory import AgentMemory

        # Check if AgentExecutor is available
        if AgentExecutor is None or create_tool_calling_agent is None:
            logger.info("AgentExecutor not available, using simple chain fallback")
            return None

        # Create prompt with memory placeholder
        prompt = ChatPromptTemplate.from_messages([
            ("system", self.AGENT_SYSTEM_PROMPT),
            MessagesPlaceholder(variable_name="chat_history"),
            ("human", "{input}"),
            MessagesPlaceholder(variable_name="agent_scratchpad"),
        ])

        # Get LLM
        llm = self.llm_service.get_llm()

        # Create agent with tools
        if self._tools:
            try:
                agent = create_tool_calling_agent(llm, self._tools, prompt)
                executor = AgentExecutor(
                    agent=agent,
                    tools=self._tools,
                    verbose=False,
                    handle_parsing_errors=True,
                    max_iterations=5,
                )
            except Exception as e:
                logger.warning(f"Could not create tool-calling agent: {e}. Using simple chain.")
                executor = None
        else:
            executor = None

        return executor

    def get_agent_with_memory(self, memory: "AgentMemory") -> RunnableWithMessageHistory:
        """
        Get the agent executor wrapped with message history.
        This enables the agent to access conversation history.
        """
        from .agent_memory import AgentMemory

        executor = self._build_agent_executor(memory)

        if executor is None:
            # Fall back to a simple chain without tools
            return None

        # Wrap with message history
        agent_with_history = RunnableWithMessageHistory(
            executor,
            lambda session_id: memory.get_langchain_history(),
            input_messages_key="input",
            history_messages_key="chat_history",
        )

        return agent_with_history

    async def invoke_agent(
        self,
        message: str,
        memory: "AgentMemory",
        **kwargs
    ) -> str:
        """
        Invoke the LangChain agent with memory support.
        """
        from .agent_memory import AgentMemory

        try:
            agent = self.get_agent_with_memory(memory)

            if agent is None:
                # Fallback to direct LLM call without agent
                return await self._invoke_llm_direct(message, memory, **kwargs)

            # Build input with user profile
            user_profile = json.dumps(self._build_user_profile_for_agent())

            result = await agent.ainvoke(
                {
                    "input": message,
                    "agent_instructions": self._get_agent_instructions(),
                    "user_profile": user_profile,
                    "cv_context": self._get_cv_context_for_prompt(),
                },
                config={"configurable": {"session_id": self.user_id}}
            )

            return result.get("output", str(result))

        except Exception as e:
            logger.error(f"Error invoking agent: {e}")
            # Fallback to direct LLM
            return await self._invoke_llm_direct(message, memory, **kwargs)

    async def _invoke_llm_direct(
        self,
        message: str,
        memory: "AgentMemory",
        **kwargs
    ) -> str:
        """
        Fallback method to invoke LLM directly without agent framework.
        Used when agent creation fails or tools are not available.
        """
        prompt = ChatPromptTemplate.from_template(
            self.AGENT_SYSTEM_PROMPT + "\n\nConversation History:\n{history}\n\nUser: {input}\n\nAssistant:"
        )
        chain = self.llm_service.create_chain(prompt)

        result = await self.llm_service.invoke_chain(chain, {
            "agent_instructions": self._get_agent_instructions(),
            "user_profile": json.dumps(self._build_user_profile_for_agent()),
            "cv_context": self._get_cv_context_for_prompt(),
            "history": memory.get_history_text(10),
            "input": message,
        })

        return result

    async def _stream_llm_direct(
        self,
        message: str,
        memory: "AgentMemory",
        prompt_template=None,
        extra_vars: Optional[Dict[str, Any]] = None,
    ):
        """
        Stream LLM response token-by-token.
        Uses the same prompt structure as _invoke_llm_direct but streams.
        Subclasses can pass a custom prompt_template and extra_vars.
        """
        if prompt_template is None:
            prompt_template = ChatPromptTemplate.from_template(
                self.AGENT_SYSTEM_PROMPT + "\n\nConversation History:\n{history}\n\nUser: {input}\n\nAssistant:"
            )

        chain = self.llm_service.create_chain(prompt_template)

        input_data = {
            "agent_instructions": self._get_agent_instructions(),
            "user_profile": json.dumps(self._build_user_profile_for_agent()),
            "cv_context": self._get_cv_context_for_prompt(),
            "history": memory.get_history_text(10),
            "input": message,
        }
        if extra_vars:
            input_data.update(extra_vars)

        async for token in self.llm_service.stream_chain(chain, input_data):
            yield token

    def _build_user_profile_for_agent(self) -> Dict[str, Any]:
        """
        Build user profile for agent context.
        Subclasses can override to add more data.
        """
        return {
            "user_id": self.user_id,
            **self.user_data
        }

    def _get_cv_context_for_prompt(self) -> str:
        """
        Build a formatted CV context string for injection into prompts.
        Subclasses with CV data should override this.
        Returns 'No CV data available' by default.
        """
        return "No CV data available. Ask the user to upload their CV for personalized responses."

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
