from pydantic_settings import BaseSettings
from pathlib import Path

class Settings(BaseSettings):
    PROJECT_NAME: str = "CV Reviewer AI Service"
    API_V1_STR: str = "/api/v1"
    
    # Database Configuration
    DATABASE_URL: str = "postgresql+asyncpg://user:password@localhost:5432/cv_analyzer"
    DATABASE_ECHO: bool = False
    
    # AI Configuration - LangChain/LLM
    OPENAI_API_KEY: str | None = None
    OPENAI_API_BASE: str | None = None  # For local LLM providers (e.g., http://localhost:1234/v1)
    LLM_MODEL: str = "gpt-3.5-turbo"  # or gpt-4, gpt-4-turbo, or local model name
    LLM_TEMPERATURE: float = 0.1
    LLM_MAX_TOKENS: int = 2000
    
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
    
    class Config:
        env_file = ".env"
        extra = "ignore"  # Ignore extra env vars not defined in Settings

settings = Settings()

# Ensure upload directory exists
settings.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
