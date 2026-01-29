from langchain_openai import ChatOpenAI
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.prompts import ChatPromptTemplate, PromptTemplate
from app.core.config import settings
from typing import Optional
import tiktoken
import asyncio
import logging
import os

logger = logging.getLogger(__name__)

# Default timeout for LLM requests (seconds)
DEFAULT_LLM_TIMEOUT = 60


class LangChainService:
    """Core LangChain service for LLM interactions with timeout support"""

    def __init__(self):
        self.llm = None
        self.encoding = None
        self._initialize_llm()
        self._initialize_tokenizer()

    def _initialize_llm(self):
        """Initialize the LLM based on configuration"""
        # Check if using Google Gemini
        if settings.GOOGLE_API_KEY or (settings.OPENAI_API_KEY and settings.OPENAI_API_KEY.startswith("AIza")):
            self._initialize_gemini()
            return

        # Fallback to OpenAI initialization
        # For local LLM providers, API key is not required
        if not settings.OPENAI_API_KEY and not settings.OPENAI_API_BASE:
            raise ValueError(
                "Either OPENAI_API_KEY, GOOGLE_API_KEY or OPENAI_API_BASE (for local LLM) must be set")

        llm_kwargs = {
            "model": settings.LLM_MODEL,
            "temperature": settings.LLM_TEMPERATURE,
            "max_tokens": settings.LLM_MAX_TOKENS,
            "request_timeout": DEFAULT_LLM_TIMEOUT,  # Add timeout
        }

        # Support local LLM providers via custom base URL
        if settings.OPENAI_API_BASE:
            llm_kwargs["base_url"] = settings.OPENAI_API_BASE
            # Use a dummy key for local LLM providers that don't require one
            llm_kwargs["api_key"] = settings.OPENAI_API_KEY or "not-needed"
        else:
            llm_kwargs["api_key"] = settings.OPENAI_API_KEY

        self.llm = ChatOpenAI(**llm_kwargs)

    def _initialize_gemini(self):
        """Initialize Google Gemini LLM"""
        api_key = settings.GOOGLE_API_KEY

        # Fallback to OPENAI_API_KEY if it looks like a Google key (starts with AIza)
        if not api_key and settings.OPENAI_API_KEY and settings.OPENAI_API_KEY.startswith("AIza"):
            api_key = settings.OPENAI_API_KEY
            logger.info(
                "Using OPENAI_API_KEY as Google API Key (detected AIza prefix)")

        if not api_key:
            raise ValueError("GOOGLE_API_KEY must be set for Gemini models")

        # Determine model name - map generic names to Gemini specific ones if needed
        model = settings.LLM_MODEL
        if "gpt" in model or model == "gemini-pro":
            # For free tier or standard access, gemini-pro is often the correct identifier for v1beta
            # But the error suggests v1beta issues. Let's try gemini-1.5-flash-latest or just gemini-1.5-flash
            # Sometimes explicit version helps.
            model = "gemini-3-flash-preview"
            logger.warning(
                f"Model {settings.LLM_MODEL} incompatible with Gemini. Switching to {model}")

        self.llm = ChatGoogleGenerativeAI(
            model=model,
            google_api_key=api_key,
            temperature=settings.LLM_TEMPERATURE,
            max_output_tokens=settings.LLM_MAX_TOKENS,
            convert_system_message_to_human=True,
            request_timeout=DEFAULT_LLM_TIMEOUT,
        )
        logger.info(f"Initialized Google Gemini with model: {model}")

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
                    return "".join([str(item) for item in content])
                return str(content)
            return str(result)
        except asyncio.TimeoutError:
            logger.error(f"LLM request timed out after {timeout}s")
            raise TimeoutError(
                f"LLM request timed out after {timeout} seconds")
        except Exception as e:
            logger.error(f"Error invoking LangChain: {str(e)}")
            raise Exception(f"Error invoking LangChain: {str(e)}")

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
