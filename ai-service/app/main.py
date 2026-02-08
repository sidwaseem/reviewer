from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.routes import cv, jobs, chat, features, audio
from app.db import Base, engine
from contextlib import asynccontextmanager
import logging

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifespan events for startup and shutdown"""
    # Startup: Database tables are managed by Prisma in the Next.js app
    # We only connect to the existing schema, no table creation
    logger.info("AI Service starting - connecting to shared reviewer database")

    yield

    # Shutdown: Clean up resources
    logger.info("AI Service shutting down")
    await engine.dispose()

app = FastAPI(
    title="CV Reviewer AI Service",
    description="LangChain-powered microservice for CV analysis, ATS scoring, job matching, and career recommendations",
    version="2.0.0",
    lifespan=lifespan
)

# CORS Configuration
origins = [
    "http://localhost:3000",  # Next.js frontend
    "http://localhost:3001",  # Alternative frontend port
    "*",  # Allow all origins in development (restrict in production)
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Health Check
@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "service": "ai-service",
        "version": "2.2.0",
        "features": [
            "CV Upload & Parsing",
            "ATS Scoring",
            "Job Matching",
            "Career Recommendations",
            "Jarvis - AI Career Assistant",
            "Friday - AI Recruiter Assistant",
            "Conversational Job Search",
            "Career Coaching",
            "Job Aggregation & Proactive Matching",
            "Mock Interviews with AI Feedback",
            "Salary Negotiation Practice",
            "Cover Letter Generation",
            "Application Assistance",
            "Audio Conversations (Voice Chat)"
        ]
    }

# Include Routers
app.include_router(cv.router, prefix="/api/cv", tags=["CV Analysis"])
app.include_router(jobs.router, prefix="/api/jobs", tags=["Job Management"])
app.include_router(chat.router, prefix="/api/chat", tags=["AI Chat (Jarvis & Friday)"])
app.include_router(features.router, prefix="/api/features", tags=["Advanced Features (Phase 4 & 5)"])
app.include_router(audio.router, prefix="/api/chat/audio", tags=["Audio Chat"])
