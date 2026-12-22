from pydantic_settings import BaseSettings, SettingsConfigDict
from pathlib import Path
from typing import Optional


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env", env_ignore_empty=True, extra="ignore")

    PROJECT_NAME: str = "CV Reviewer AI Service"
    API_V1_STR: str = "/api/v1"

    # Database Configuration
    DATABASE_URL: str
    DATABASE_ECHO: bool = False

    # AI Configuration - LangChain/LLM
    OPENAI_API_KEY: Optional[str] = None
    OPENAI_API_BASE: Optional[str] = None
    GOOGLE_API_KEY: Optional[str] = None
    LLM_MODEL: str = "gemini-2.0-flash"
    LLM_TEMPERATURE: float = 0.1
    LLM_MAX_TOKENS: int = 2000

    # Local LLM Configuration (alternative naming)
    LOCAL_LLM_ENABLED: bool = False
    LOCAL_LLM_ENDPOINT: Optional[str] = None
    LOCAL_LLM_MODEL: Optional[str] = None

    # OpenRouter Configuration
    OPENROUTER_API_KEY: Optional[str] = None
    OPENROUTER_MODEL: str = "openrouter/auto"
    OPENROUTER_SITE_URL: Optional[str] = None
    OPENROUTER_SITE_NAME: Optional[str] = None

    # CV Parsing Mode: "ultra_fast" (1 LLM call), "fast" (2-3 calls), "full" (4 calls)
    # Use "ultra_fast" or "fast" for local LLMs to avoid timeouts
    CV_PARSE_MODE: str = "fast"

    @property
    def effective_api_base(self) -> Optional[str]:
        """Get the effective API base URL (prefer LOCAL_LLM_ENDPOINT if enabled)"""
        if self.LOCAL_LLM_ENABLED and self.LOCAL_LLM_ENDPOINT:
            return self.LOCAL_LLM_ENDPOINT
        return self.OPENAI_API_BASE

    @property
    def effective_model(self) -> str:
        """Get the effective model name (prefer LOCAL_LLM_MODEL if enabled)"""
        if self.LOCAL_LLM_ENABLED and self.LOCAL_LLM_MODEL:
            return self.LOCAL_LLM_MODEL
        return self.LLM_MODEL

    # Embedding Configuration
    EMBEDDING_MODEL: str = "all-MiniLM-L6-v2"
    EMBEDDING_DIMENSION: int = 384

    # File Upload Configuration
    UPLOAD_DIR: Path = Path("./uploads")
    MAX_FILE_SIZE_MB: int = 10
    ALLOWED_EXTENSIONS: set = {".pdf", ".docx", ".doc"}

    # ATS Scoring Weights
    ATS_KEYWORD_WEIGHT: float = 0.25
    ATS_FORMAT_WEIGHT: float = 0.15
    ATS_COMPLETENESS_WEIGHT: float = 0.20
    ATS_EXPERIENCE_WEIGHT: float = 0.25
    ATS_SKILLS_WEIGHT: float = 0.15

    # Job Matching Configuration
    JOB_MATCH_TOP_N: int = 10
    JOB_MATCH_MIN_SCORE: float = 0.5

    # Recommendation Configuration
    MAX_RECOMMENDATIONS: int = 5

    # Audio Configuration
    OPENAI_TTS_MODEL: str = "tts-1"
    JARVIS_TTS_VOICE: str = "onyx"
    FRIDAY_TTS_VOICE: str = "nova"
    OPENAI_STT_MODEL: str = "whisper-1"
    AUDIO_MAX_DURATION_SECONDS: int = 120
    AUDIO_ENABLED: bool = True


settings = Settings()

# Ensure upload directory exists
settings.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
