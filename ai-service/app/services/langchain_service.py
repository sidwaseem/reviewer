from langchain_openai import ChatOpenAI
from langchain_core.prompts import ChatPromptTemplate, PromptTemplate
from app.core.config import settings
from typing import Optional
import tiktoken

class LangChainService:
    """Core LangChain service for LLM interactions"""
    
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
    
    async def invoke_chain(self, chain, input_data: dict) -> str:
        """Invoke a chain with input data and return the result"""
        try:
            result = await chain.ainvoke(input_data)
            return result.content if hasattr(result, 'content') else str(result)
        except Exception as e:
            raise Exception(f"Error invoking LangChain: {str(e)}")

# Global instance
langchain_service = LangChainService()
