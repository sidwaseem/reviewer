from langchain_openai import ChatOpenAI
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.prompts import ChatPromptTemplate, PromptTemplate
from langchain_core.messages import HumanMessage
from app.core.config import settings
from typing import Optional
import tiktoken
import asyncio
import logging
import os
import httpx

logger = logging.getLogger(__name__)

# Default timeout for LLM requests (seconds)
DEFAULT_LLM_TIMEOUT = 60

# Flag to force MockLLM (set via environment variable)
FORCE_MOCK_LLM = os.getenv("FORCE_MOCK_LLM", "false").lower() in ("true", "1", "yes")


class MockLLM:
    """Mock LLM for testing when API keys are missing or LLM is unavailable"""
    def __init__(self, model_name: str = "mock-model"):
        self.model_name = model_name
        logger.info(f"MockLLM initialized ({model_name}) - Using mock responses")

    async def ainvoke(self, input_input: any, config: any = None):
        from langchain_core.messages import AIMessage

        # Determine content based on intent classification prompt vs general chat
        content = ""
        input_str = str(input_input).lower()

        # Check for intent classification prompt specifically
        # Must have BOTH "classify" AND specific classification markers
        is_intent_classification = (
            "classify the user's message intent" in input_str or
            ("classify" in input_str and "categories:" in input_str and "return json" in input_str)
        )

        if is_intent_classification:
            # Mock intent classification - only triggered by actual classification prompts
            if "job" in input_str or "search" in input_str or "find" in input_str:
                content = '{"intent": "job_search", "confidence": 0.9, "reasoning": "User is looking for jobs"}'
            elif "interview" in input_str:
                content = '{"intent": "interview_prep", "confidence": 0.9, "reasoning": "User wants interview help"}'
            elif "salary" in input_str or "negotiate" in input_str:
                content = '{"intent": "salary_info", "confidence": 0.9, "reasoning": "User asking about salary"}'
            elif "cv" in input_str or "resume" in input_str:
                content = '{"intent": "cv_help", "confidence": 0.9, "reasoning": "User wants CV assistance"}'
            elif "career" in input_str or "advice" in input_str:
                content = '{"intent": "career_advice", "confidence": 0.9, "reasoning": "User seeking career advice"}'
            elif "candidate" in input_str or "recruit" in input_str or "hire" in input_str:
                content = '{"intent": "candidate_search", "confidence": 0.9, "reasoning": "Recruiter looking for candidates"}'
            elif "outreach" in input_str or "message" in input_str:
                content = '{"intent": "outreach", "confidence": 0.9, "reasoning": "Recruiter wants to create outreach"}'
            elif "screen" in input_str or "evaluate" in input_str:
                content = '{"intent": "screening", "confidence": 0.9, "reasoning": "Recruiter wants to screen candidates"}'
            else:
                content = '{"intent": "general", "confidence": 0.8, "reasoning": "General conversation"}'
        elif "extract" in input_str and "entities" in input_str:
            # Mock entity extraction
            content = '{"job_titles": [], "skills": [], "locations": []}'
        elif "interview question" in input_str or "generate question" in input_str:
            # Mock interview questions
            content = """Here are some interview questions for you:

1. Tell me about yourself and your background.
2. What interests you about this role?
3. Describe a challenging project you worked on.
4. How do you handle tight deadlines?
5. Where do you see yourself in 5 years?"""
        elif "feedback" in input_str or "evaluate" in input_str or "score" in input_str:
            # Mock feedback/scoring
            content = """Score: 75/100

Strengths:
- Good structure in your response
- Demonstrated relevant experience
- Showed enthusiasm for the role

Areas for Improvement:
- Provide more specific examples
- Quantify your achievements
- Practice speaking more concisely"""
        elif "cover letter" in input_str:
            # Mock cover letter
            content = """Dear Hiring Manager,

I am writing to express my strong interest in the position at your company. With my background in technology and passion for innovation, I believe I would be a valuable addition to your team.

Throughout my career, I have developed strong skills that align well with your requirements. I am excited about the opportunity to contribute to your mission.

Thank you for considering my application. I look forward to discussing how I can contribute to your team.

Best regards"""
        elif "company" in input_str and "research" in input_str:
            # Mock company research
            content = """Company Overview:
A leading technology company known for innovation and excellent workplace culture.

Key Facts:
- Industry leader in their market
- Strong focus on employee development
- Commitment to diversity and inclusion

Interview Tips:
- Research their recent product launches
- Understand their company values
- Prepare questions about team culture"""
        elif "you are friday" in input_str or "recruiter" in input_str or "employer" in input_str:
            # Friday agent response - recruiter assistant
            if "candidate" in input_str or "find" in input_str or "search" in input_str:
                content = """I'd be happy to help you find candidates! To search effectively, I'll need:

1. **Role/Position**: What position are you hiring for?
2. **Required Skills**: What technical or soft skills are must-haves?
3. **Experience Level**: Junior, mid-level, or senior?
4. **Location**: Any geographic preferences or remote options?

Once you provide these details, I can search our database for matching candidates."""
            elif "outreach" in input_str or "message" in input_str:
                content = """I can help you craft a compelling outreach message! Here's a template:

---
Hi [Candidate Name],

I came across your profile and was impressed by your experience in [specific skill/area]. We're currently looking for a [Role] at [Company], and I think you could be a great fit.

Would you be open to a quick conversation to learn more?

Best regards,
[Your Name]
---

Would you like me to personalize this further?"""
            elif "screen" in input_str or "evaluate" in input_str:
                content = """To screen a candidate effectively, I'll evaluate them against your job requirements. Please share:

1. The candidate's CV or profile details
2. The job requirements or description

I'll provide an assessment including:
- Fit Score (1-10)
- Matching strengths
- Potential gaps
- Overall recommendation"""
            else:
                content = """Hello! I'm Friday, your AI recruiting assistant. I can help you with:

- **Finding Candidates**: Search for talent matching your requirements
- **Outreach Messages**: Create personalized recruitment messages
- **Candidate Screening**: Evaluate candidates against job requirements
- **Interview Planning**: Prepare interview questions and structure

What would you like help with today?"""
        else:
            # General helpful response - check if it's Jarvis or generic
            if "you are jarvis" in input_str or "job seeker" in input_str or "career" in input_str:
                content = """Hello! I'm Jarvis, your AI career assistant. I'm currently running in demo mode with limited capabilities.

I can help you with:
- Job search guidance
- Interview preparation tips
- Career advice
- CV/resume feedback
- Salary negotiation strategies

What would you like help with today?"""
            else:
                content = """Hello! I'm your AI assistant. I'm currently running in demo mode.

How can I help you today? I can assist with:
- Answering questions
- Providing guidance
- Having a conversation

Just let me know what you need!"""

        return AIMessage(content=content)

    def __or__(self, other):
        return self  # Simple mock chain support

class LangChainService:
    """Core LangChain service for LLM interactions with timeout support"""

    def __init__(self):
        self.llm = None
        self.encoding = None
        self._model_info = {
            "provider": "unknown",
            "model": "unknown",
            "endpoint": None,
            "status": "not_initialized"
        }
        self._initialize_llm()
        self._initialize_tokenizer()
        self._log_model_info()

    def _log_model_info(self):
        """Log the current LLM model configuration"""
        logger.info("=" * 60)
        logger.info("LLM MODEL CONFIGURATION")
        logger.info("=" * 60)
        logger.info(f"  Provider:  {self._model_info['provider']}")
        logger.info(f"  Model:     {self._model_info['model']}")
        if self._model_info['endpoint']:
            logger.info(f"  Endpoint:  {self._model_info['endpoint']}")
        logger.info(f"  Status:    {self._model_info['status']}")
        logger.info("=" * 60)

    def get_model_info(self) -> dict:
        """Get information about the current LLM model"""
        return self._model_info.copy()

    def _initialize_llm(self):
        """Initialize the LLM based on configuration"""
        # Check if MockLLM is forced via environment variable
        if FORCE_MOCK_LLM:
            logger.info("FORCE_MOCK_LLM is set - using MockLLM")
            self.llm = MockLLM("forced-mock")
            self._model_info = {
                "provider": "MockLLM",
                "model": "forced-mock",
                "endpoint": None,
                "status": "active (forced)"
            }
            return

        # Get effective settings (supports both LOCAL_LLM_* and OPENAI_API_* naming)
        api_base = settings.effective_api_base
        model_name = settings.effective_model

        logger.info(f"LLM Config: LOCAL_LLM_ENABLED={settings.LOCAL_LLM_ENABLED}, api_base={api_base}, model={model_name}")

        try:
            # Check if local LLM is explicitly enabled
            if settings.LOCAL_LLM_ENABLED and api_base:
                if self._test_local_llm_connection(api_base):
                    self._initialize_local_llm(api_base, model_name)
                    return
                else:
                    logger.warning("Local LLM server not available. Falling back to MockLLM.")
                    self.llm = MockLLM("local-unavailable")
                    self._model_info = {
                        "provider": "MockLLM",
                        "model": "local-unavailable",
                        "endpoint": api_base,
                        "status": "fallback (local LLM unavailable)"
                    }
                    return

            # Check if using Google Gemini
            if settings.GOOGLE_API_KEY or (settings.OPENAI_API_KEY and settings.OPENAI_API_KEY.startswith("AIza")):
                self._initialize_gemini()
                return

            # Check if a local LLM server (like LM Studio) is configured via OPENAI_API_BASE
            if api_base:
                if self._test_local_llm_connection(api_base):
                    self._initialize_local_llm(api_base, model_name)
                    return
                else:
                    logger.warning("Local LLM server not available. Falling back to MockLLM.")
                    self.llm = MockLLM("local-unavailable")
                    self._model_info = {
                        "provider": "MockLLM",
                        "model": "local-unavailable",
                        "endpoint": api_base,
                        "status": "fallback (local LLM unavailable)"
                    }
                    return

            # Fallback to OpenAI initialization
            if not settings.OPENAI_API_KEY:
                logger.warning("No API keys found. Falling back to MockLLM.")
                self.llm = MockLLM("mock-openai")
                self._model_info = {
                    "provider": "MockLLM",
                    "model": "mock-openai",
                    "endpoint": None,
                    "status": "fallback (no API keys)"
                }
                return

            llm_kwargs = {
                "model": model_name,
                "temperature": settings.LLM_TEMPERATURE,
                "max_tokens": settings.LLM_MAX_TOKENS,
                "request_timeout": DEFAULT_LLM_TIMEOUT,
                "api_key": settings.OPENAI_API_KEY,
            }

            self.llm = ChatOpenAI(**llm_kwargs)
            self._model_info = {
                "provider": "OpenAI",
                "model": model_name,
                "endpoint": "https://api.openai.com",
                "status": "active"
            }
            logger.info(f"Initialized OpenAI LLM with model: {model_name}")

        except Exception as e:
            logger.error(f"Failed to initialize LLM: {e}. Falling back to MockLLM.")
            self.llm = MockLLM("fallback")
            self._model_info = {
                "provider": "MockLLM",
                "model": "fallback",
                "endpoint": None,
                "status": f"fallback (error: {str(e)[:50]})"
            }

    def _test_local_llm_connection(self, api_base: str) -> bool:
        """Test if the local LLM server is available and has a model loaded"""
        if not api_base:
            return False

        try:
            # Try to get models list from the local server
            base_url = api_base.rstrip('/')
            models_url = f"{base_url}/models"

            logger.info(f"Testing local LLM connection at {models_url}")
            response = httpx.get(models_url, timeout=5.0)
            if response.status_code == 200:
                data = response.json()
                models = data.get("data", [])
                if models:
                    model_ids = [m.get("id", "unknown") for m in models]
                    logger.info(f"Local LLM server has {len(models)} model(s) available: {model_ids}")
                    return True
                else:
                    logger.warning("Local LLM server responded but has no models loaded")
                    return False
            else:
                logger.warning(f"Local LLM server returned status {response.status_code}")
                return False
        except httpx.ConnectError:
            logger.warning(f"Cannot connect to local LLM server at {api_base}")
            return False
        except Exception as e:
            logger.warning(f"Error testing local LLM connection: {e}")
            return False

    def _initialize_local_llm(self, api_base: str, model_name: str):
        """Initialize connection to a local LLM server (e.g., LM Studio, Ollama)"""
        llm_kwargs = {
            "model": model_name,
            "temperature": settings.LLM_TEMPERATURE,
            "max_tokens": settings.LLM_MAX_TOKENS,
            "request_timeout": DEFAULT_LLM_TIMEOUT,
            "base_url": api_base,
            "api_key": settings.OPENAI_API_KEY or "not-needed",
        }

        self.llm = ChatOpenAI(**llm_kwargs)
        self._model_info = {
            "provider": "Local LLM (OpenAI-compatible)",
            "model": model_name,
            "endpoint": api_base,
            "status": "active"
        }
        logger.info(f"Initialized local LLM at {api_base} with model: {model_name}")

    def _initialize_gemini(self):
        """Initialize Google Gemini LLM"""
        api_key = settings.GOOGLE_API_KEY

        if not api_key and settings.OPENAI_API_KEY and settings.OPENAI_API_KEY.startswith("AIza"):
            api_key = settings.OPENAI_API_KEY

        if not api_key:
            logger.warning("No Google API key found. Falling back to MockLLM.")
            self.llm = MockLLM("mock-gemini")
            self._model_info = {
                "provider": "MockLLM",
                "model": "mock-gemini",
                "endpoint": None,
                "status": "fallback (no Google API key)"
            }
            return

        # Map to standard Gemini names - use latest stable models
        model = settings.LLM_MODEL.lower()
        if "2.0" in model or "2-" in model:
            # Use Gemini 2.0 models
            if "flash" in model:
                model = "gemini-2.0-flash"
            else:
                model = "gemini-2.0-flash"
        elif "flash" in model:
            model = "gemini-1.5-flash"
        elif "pro" in model:
            model = "gemini-1.5-pro"
        else:
            model = "gemini-1.5-flash"

        try:
            self.llm = ChatGoogleGenerativeAI(
                model=model,
                google_api_key=api_key,
                temperature=settings.LLM_TEMPERATURE,
                max_output_tokens=settings.LLM_MAX_TOKENS,
                convert_system_message_to_human=True,
                request_timeout=DEFAULT_LLM_TIMEOUT,
            )
            self._model_info = {
                "provider": "Google Gemini",
                "model": model,
                "endpoint": "https://generativelanguage.googleapis.com",
                "status": "active"
            }
            logger.info(f"Initialized Google Gemini with model: {model}")
        except Exception as e:
            logger.error(f"Failed to initialize Gemini: {e}. Falling back to MockLLM.")
            self.llm = MockLLM("gemini-init-failed")
            self._model_info = {
                "provider": "MockLLM",
                "model": "gemini-init-failed",
                "endpoint": None,
                "status": f"fallback (Gemini error: {str(e)[:50]})"
            }

    def _initialize_tokenizer(self):
        """Initialize tokenizer for token counting"""
        try:
            self.encoding = tiktoken.encoding_for_model(settings.LLM_MODEL)
        except KeyError:
            # Fallback to cl100k_base for newer models or non-OpenAI models
            self.encoding = tiktoken.get_encoding("cl100k_base")

    def count_tokens(self, text: str) -> int:
        """Count tokens in text"""
        if self.encoding:
            return len(self.encoding.encode(text))
        return 0

    def get_llm(self):
        """Get the initialized LLM instance"""
        return self.llm

    def create_chain(self, prompt_template: ChatPromptTemplate):
        """Create a LangChain chain with the given prompt template"""
        return prompt_template | self.llm

    async def invoke_chain(self, chain, input_data: dict, timeout: int = DEFAULT_LLM_TIMEOUT) -> str:
        """
        Invoke a chain with input data and return the result.
        Includes timeout handling to prevent hanging requests.
        Falls back to MockLLM if the primary LLM fails.
        """
        try:
            result = await asyncio.wait_for(
                chain.ainvoke(input_data),
                timeout=timeout
            )

            if hasattr(result, 'content'):
                content = result.content
                if isinstance(content, list):
                    # Handle list content (e.g. from some Gemini responses or multimodal)
                    content = "".join([str(item) for item in content])
                else:
                    content = str(content)
            else:
                content = str(result)

            # Clean up response - filter out prompt text that might be echoed back
            content = self._clean_llm_response(content, input_data)

            # Log response for debugging (truncated)
            logger.debug(f"LLM response (first 200 chars): {content[:200] if content else 'EMPTY'}...")

            # Check for empty or whitespace-only response
            if not content or not content.strip():
                logger.error("LLM returned empty response")
                raise Exception("LLM returned empty response")

            return content
        except asyncio.TimeoutError:
            logger.error(f"LLM request timed out after {timeout}s")
            raise TimeoutError(
                f"LLM request timed out after {timeout} seconds")
        except Exception as e:
            error_str = str(e)
            logger.error(f"Error invoking LangChain: {error_str}")

            # Check if this is a "no models loaded" error from local LLM
            if "No models loaded" in error_str or "model" in error_str.lower():
                logger.warning("LLM unavailable - switching to MockLLM for this request")
                # Use MockLLM as fallback for this request
                mock = MockLLM("runtime-fallback")
                mock_result = await mock.ainvoke(str(input_data))
                if hasattr(mock_result, 'content'):
                    return str(mock_result.content)
                return str(mock_result)

            raise Exception(f"Error invoking LangChain: {error_str}")

    def _clean_llm_response(self, response: str, input_data: dict) -> str:
        """
        Clean LLM response by removing echoed prompt text.
        Some LLMs (especially local ones) may echo the prompt back.
        """
        # Common prompt fragments that should not appear in the response
        prompt_indicators = [
            "You are an expert CV parser",
            "You are an expert CV analyzer",
            "Return ONLY a valid JSON",
            "Return ONLY the summary text",
            "CV Text:",
            "Extract personal information",
            "Extract and categorize all skills",
            "Extract work experience",
        ]

        # Check if response contains prompt text
        for indicator in prompt_indicators:
            if indicator in response:
                logger.warning(f"LLM response contains prompt text ('{indicator[:30]}...'). Attempting to clean.")

                # Try to find the actual response after the prompt
                # Look for JSON content
                import re
                json_match = re.search(r'\{[\s\S]*\}', response)
                if json_match:
                    return json_match.group(0)

                # Look for content after common separators
                for sep in ['\n\n', 'Response:', 'Output:', 'Answer:', '```']:
                    if sep in response:
                        parts = response.split(sep)
                        if len(parts) > 1:
                            # Return the last significant part
                            for part in reversed(parts):
                                part = part.strip()
                                if part and len(part) > 20 and indicator not in part:
                                    return part

                # If we can't extract clean content, log error and return as-is
                logger.error("Could not clean prompt text from LLM response")
                break

        return response

    async def invoke_chain_safe(self, chain, input_data: dict, timeout: int = DEFAULT_LLM_TIMEOUT, default: str = "") -> str:
        """
        Safely invoke a chain - returns default value on error instead of raising.
        Useful for non-critical LLM calls like generating match reasons.
        """
        try:
            return await self.invoke_chain(chain, input_data, timeout)
        except Exception as e:
            logger.warning(f"LLM call failed (using default): {str(e)}")
            return default


# Global instance
langchain_service = LangChainService()
