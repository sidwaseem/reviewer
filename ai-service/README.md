# CV Analysis Service - LangChain Powered

A comprehensive microservice for intelligent CV analysis, ATS scoring, job matching, and personalized career recommendations using LangChain and FastAPI.

## Features

### 🤖 Conversational AI Agents (NEW)

Two AI-powered assistants built with LangChain Agent architecture:

#### Jarvis - Job Seeker Assistant
- **Job Search**: Find and recommend jobs based on your profile
- **Career Advice**: Personalized guidance for career development
- **Interview Prep**: Practice questions and preparation tips
- **Salary Info**: Benchmarking and negotiation strategies
- **CV Review**: Feedback and optimization suggestions

#### Friday - Recruiter Assistant
- **Candidate Search**: Find candidates matching job requirements
- **Outreach Generation**: Personalized recruitment messages
- **Candidate Screening**: Evaluate candidates against requirements
- **Interview Planning**: Coordinate and prepare interviews

**Memory Features**:
- Conversation history with LangChain integration
- Context accumulation across messages
- Preference learning over sessions
- Optional database persistence

### 🔍 CV Analysis

- **Document Processing**: Upload and parse PDF/DOCX CVs
- **Information Extraction**: Extract personal info, skills, work experience, education using LangChain
- **Professional Summary**: AI-generated professional summaries

### 📊 ATS Scoring

- **Multi-dimensional Scoring**: Keyword density, format, completeness, experience, skills
- **Actionable Feedback**: Specific suggestions to improve ATS compatibility
- **Score Breakdown**: Detailed breakdown of scoring components

### 🎯 Job Matching

- **Semantic Search**: FAISS-powered vector similarity matching
- **Skills Alignment**: Calculate skill overlap between CV and job requirements
- **Experience Matching**: Evaluate experience level compatibility
- **AI Explanations**: LLM-generated match reasons

### 💡 Career Recommendations

- **Skill Gap Analysis**: Identify missing skills for target roles
- **Learning Paths**: Personalized course and certification recommendations
- **CV Improvements**: Specific suggestions to enhance CV quality
- **Career Progression**: Next role suggestions with required skills

## Technology Stack

- **Framework**: FastAPI (async)
- **AI/ML**: LangChain, OpenAI GPT-3.5/4
- **Database**: PostgreSQL with SQLAlchemy (async)
- **Vector Search**: FAISS, Sentence Transformers
- **Document Processing**: PyPDF2, python-docx

## Installation

### Prerequisites

- Python 3.10+
- PostgreSQL database
- OpenAI API key

### Setup

1. **Clone and navigate to the project**

```bash
cd ai-service
```

2. **Create virtual environment**

```bash
python -m venv venv
venv\Scripts\activate  # Windows
# source venv/bin/activate  # Linux/Mac
```

3. **Install dependencies**

```bash
pip install -r requirements.txt
```

3. **update dependencies after installing new packages**

```bash
pip freeze > requirements.txt
```

4. **Configure environment**

```bash
copy .env.example .env
# Edit .env with your configuration
```

Required environment variables:

- `DATABASE_URL`: PostgreSQL connection string
- `OPENAI_API_KEY`: Your OpenAI API key
- `LLM_MODEL`: Model to use (gemini-3-flash-preview, gpt-3.5-turbo, gpt-4, etc.)

5. **Run the service**

```bash
uvicorn app.main:app --reload --port 8000
```

The service will be available at `http://localhost:8000`

## API Documentation

Once running, visit:

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

### Key Endpoints

#### Conversational AI (Chat)

- `POST /api/chat/message` - Send message to AI agent (Jarvis or Friday)
- `GET /api/chat/history/{user_id}` - Get conversation history
- `DELETE /api/chat/history/{user_id}` - Clear conversation history

#### CV Management

- `POST /api/cv/upload` - Upload CV file
- `POST /api/cv/analyze/{cv_id}` - Analyze CV
- `GET /api/cv/analysis/{cv_id}` - Get analysis results
- `POST /api/cv/match/{cv_id}` - Find matching jobs
- `POST /api/cv/recommendations/{cv_id}` - Generate recommendations

#### Job Management

- `POST /api/jobs/create` - Create job posting
- `GET /api/jobs/{job_id}` - Get job details
- `GET /api/jobs/list` - List all jobs
- `PUT /api/jobs/{job_id}` - Update job
- `DELETE /api/jobs/{job_id}` - Delete job

## Usage Example

### Chat with AI Agents

#### Talk to Jarvis (Job Seeker Assistant)

```bash
curl -X POST "http://localhost:8000/api/chat/message" \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": "user123",
    "agent_type": "JARVIS",
    "message": "Help me find Python developer jobs in London",
    "use_agent": true
  }'
```

Response:

```json
{
  "message": "I found several Python developer positions in London that match your profile...",
  "suggestions": [
    "Show me more options",
    "Filter by remote only",
    "What skills should I highlight?"
  ],
  "jobs": [...],
  "metadata": {
    "intent": "job_search",
    "confidence": 0.95,
    "used_agent": true
  }
}
```

#### Talk to Friday (Recruiter Assistant)

```bash
curl -X POST "http://localhost:8000/api/chat/message" \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": "recruiter456",
    "agent_type": "FRIDAY",
    "message": "Find me senior React developers with 5+ years experience"
  }'
```

#### Using Agent Memory

The agents automatically maintain conversation context:

```bash
# First message
curl -X POST "http://localhost:8000/api/chat/message" \
  -d '{"user_id": "user123", "agent_type": "JARVIS", "message": "I want to be a data scientist"}'

# Follow-up (context remembered)
curl -X POST "http://localhost:8000/api/chat/message" \
  -d '{"user_id": "user123", "agent_type": "JARVIS", "message": "What skills do I need?"}'
# Jarvis remembers you want to be a data scientist
```

### 1. Upload a CV

```bash
curl -X POST "http://localhost:8000/api/cv/upload" \
  -F "file=@resume.pdf"
```

Response:

```json
{
  "cv_id": 1,
  "filename": "resume.pdf",
  "status": "uploaded",
  "upload_date": "2024-01-25T10:30:00",
  "message": "CV uploaded successfully"
}
```

### 2. Analyze the CV

```bash
curl -X POST "http://localhost:8000/api/cv/analyze/1"
```

Response includes:

- Professional summary
- Personal information
- Skills (technical, soft, tools, languages)
- Work experience and education
- ATS score (0-100) with breakdown
- Improvement suggestions

### 3. Find Matching Jobs

```bash
curl -X POST "http://localhost:8000/api/cv/match/1?top_n=5"
```

Returns top 5 matching jobs with:

- Match score (0-1)
- Score breakdown (semantic, skills, experience)
- AI-generated match reasons

### 4. Get Career Recommendations

```bash
curl -X POST "http://localhost:8000/api/cv/recommendations/1"
```

Returns personalized recommendations for:

- CV improvements
- Skill gaps to address
- Learning paths
- Career progression

## Database Schema

### Tables

- **cvs**: Uploaded CV files and metadata
- **cv_analyses**: Parsed CV data and analysis results
- **jobs**: Job postings with embeddings
- **job_matches**: CV-Job match results
- **recommendations**: Career recommendations

Database tables are automatically created on startup.

## Configuration

### ATS Scoring Weights

Customize in `.env`:

```
ATS_KEYWORD_WEIGHT=0.25
ATS_FORMAT_WEIGHT=0.15
ATS_COMPLETENESS_WEIGHT=0.20
ATS_EXPERIENCE_WEIGHT=0.25
ATS_SKILLS_WEIGHT=0.15
```

### LLM Settings

```
LLM_MODEL=gemini-3-flash-preview
LLM_TEMPERATURE=0.1
LLM_MAX_TOKENS=2000
```

### Job Matching

```
JOB_MATCH_TOP_N=10
JOB_MATCH_MIN_SCORE=0.5
```

## Architecture

```
┌─────────────┐
│   Client    │
└──────┬──────┘
       │
┌──────▼──────────────────────────┐
│      FastAPI Application        │
│  ┌──────────┐  ┌─────────────┐ │
│  │ CV Routes│  │ Job Routes  │ │
│  └────┬─────┘  └──────┬──────┘ │
└───────┼────────────────┼────────┘
        │                │
┌───────▼────────────────▼────────┐
│      Service Layer              │
│  ┌──────────┐  ┌──────────────┐│
│  │CV Parser │  │ Job Matcher  ││
│  ├──────────┤  ├──────────────┤│
│  │ATS Scorer│  │Recommendation││
│  └────┬─────┘  └──────┬───────┘│
└───────┼────────────────┼────────┘
        │                │
┌───────▼────────────────▼────────┐
│      LangChain + LLM            │
│  (gemini-3-flash-preview)       │
└─────────────────────────────────┘
        │
┌───────▼────────────────────────┐
│    PostgreSQL Database          │
└─────────────────────────────────┘
```

## Development

### Project Structure

```
ai-service/
├── app/
│   ├── agents/                 # Conversational AI Agents
│   │   ├── __init__.py
│   │   ├── base_agent.py      # Base agent with LangChain integration
│   │   ├── agent_memory.py    # Memory system with LangChain support
│   │   ├── jarvis_agent.py    # Job seeker assistant
│   │   └── friday_agent.py    # Recruiter assistant
│   ├── api/
│   │   └── routes/
│   │       ├── cv.py          # CV endpoints
│   │       ├── jobs.py        # Job endpoints
│   │       └── chat.py        # Chat/Agent endpoints
│   ├── core/
│   │   └── config.py          # Configuration
│   ├── db/
│   │   ├── database.py        # DB connection
│   │   └── models.py          # SQLAlchemy models
│   ├── prompts/
│   │   ├── cv_analysis_prompts.py
│   │   └── recommendation_prompts.py
│   ├── schemas/
│   │   ├── cv_schemas.py      # Pydantic schemas
│   │   ├── job_schemas.py
│   │   └── chat_schemas.py    # Chat/Agent schemas
│   ├── services/
│   │   ├── langchain_service.py
│   │   ├── cv_parser.py
│   │   ├── ats_scorer.py
│   │   ├── job_matcher.py
│   │   ├── conversation_service.py
│   │   └── recommendation_engine.py
│   ├── utils/
│   │   ├── document_processor.py
│   │   └── embeddings.py
│   └── main.py
├── docs/
│   └── architecture.md        # Architecture documentation
├── uploads/                    # CV file storage
├── requirements.txt
├── .env.example
└── README.md
```

## Future Enhancements

- [ ] Batch CV processing
- [ ] Resume builder/editor
- [x] Interview preparation recommendations (via Jarvis Agent)
- [x] Salary insights and negotiation tips (via Jarvis Agent)
- [ ] Cover letter generation
- [ ] LinkedIn profile optimization
- [ ] Real-time job alerts
- [ ] Multi-language support
- [x] Conversational AI agents with memory (Jarvis & Friday)
- [x] LangChain agent architecture with tools
- [ ] Voice-based interactions
- [ ] Webhook integrations for job boards

## License

MIT License

## Support

For issues and questions, please open an issue in the repository.
