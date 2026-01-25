from langchain_openai import ChatOpenAI
from langchain_core.prompts import ChatPromptTemplate, PromptTemplate
from app.core.config import settings
from typing import Optional
import tiktoken
import asyncio
import logging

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
        # For local LLM providers, API key is not required
        if not settings.OPENAI_API_KEY and not settings.OPENAI_API_BASE:
            raise ValueError("Either OPENAI_API_KEY or OPENAI_API_BASE (for local LLM) must be set")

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

    def _initialize_tokenizer(self):
        """Initialize tokenizer for token counting"""
        try:
            self.encoding = tiktoken.encoding_for_model(settings.LLM_MODEL)
        except KeyError:
            # Fallback to cl100k_base for newer models
            self.encoding = tiktoken.get_encoding("cl100k_base")

    def count_tokens(self, text: str) -> int:
        """Count tokens in text"""
        if self.encoding:
            return len(self.encoding.encode(text))
        return 0

    def get_llm(self) -> ChatOpenAI:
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
            return result.content if hasattr(result, 'content') else str(result)
        except asyncio.TimeoutError:
            logger.error(f"LLM request timed out after {timeout}s")
            raise TimeoutError(f"LLM request timed out after {timeout} seconds")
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
