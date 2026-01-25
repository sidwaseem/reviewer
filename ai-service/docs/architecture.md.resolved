# CV Analysis Service Architecture

## System Architecture Diagram

```mermaid
graph TB
    subgraph "Client Layer"
        FE[Frontend Application]
    end
    
    subgraph "API Layer - FastAPI"
        API[Main FastAPI App]
        CVR[CV Routes]
        JR[Jobs Routes]
        MW[Middleware & CORS]
    end
    
    subgraph "Service Layer - LangChain"
        LCS[LangChain Service]
        CVP[CV Parser]
        ATS[ATS Scorer]
        JM[Job Matcher]
        RE[Recommendation Engine]
    end
    
    subgraph "Data Processing"
        DP[Document Processor]
        EMB[Embeddings Service]
        FAISS[FAISS Vector Store]
    end
    
    subgraph "Database Layer"
        DB[(PostgreSQL/MySQL)]
        MODELS[SQLAlchemy Models]
    end
    
    subgraph "External Services"
        LLM[LLM Provider<br/>OpenAI/Local]
        EMBED[Embedding Model<br/>Sentence Transformers]
    end
    
    FE -->|HTTP Requests| API
    API --> MW
    MW --> CVR
    MW --> JR
    
    CVR --> CVP
    CVR --> ATS
    CVR --> JM
    CVR --> RE
    
    JR --> MODELS
    
    CVP --> LCS
    ATS --> LCS
    JM --> LCS
    RE --> LCS
    
    CVP --> DP
    JM --> EMB
    
    LCS -->|API Calls| LLM
    EMB -->|Generate Embeddings| EMBED
    EMB --> FAISS
    
    CVP --> MODELS
    ATS --> MODELS
    JM --> MODELS
    RE --> MODELS
    
    MODELS --> DB
    
    style FE fill:#e1f5ff
    style API fill:#fff4e1
    style LCS fill:#f0e1ff
    style DB fill:#e1ffe1
    style LLM fill:#ffe1e1
```

## Data Flow Diagram

```mermaid
sequenceDiagram
    participant Client
    participant API
    participant CVParser
    participant LangChain
    participant LLM
    participant Database
    participant JobMatcher
    participant FAISS

    Client->>API: POST /api/cv/upload (PDF/DOCX)
    API->>Database: Store CV file & metadata
    Database-->>API: Return CV ID
    API-->>Client: CV ID
    
    Client->>API: POST /api/cv/analyze/{cv_id}
    API->>CVParser: Extract & Parse CV
    CVParser->>LangChain: Initialize Chain
    LangChain->>LLM: Extract Personal Info
    LLM-->>LangChain: Structured Data
    LangChain->>LLM: Extract Professional Info
    LLM-->>LangChain: Work Experience, Education
    LangChain->>LLM: Extract Skills
    LLM-->>LangChain: Skills List
    CVParser->>Database: Store Parsed Data
    
    API->>JobMatcher: Find Matching Jobs
    JobMatcher->>Database: Fetch Job Listings
    JobMatcher->>FAISS: Semantic Search
    FAISS-->>JobMatcher: Similar Jobs
    JobMatcher->>LangChain: Score Matches
    LangChain->>LLM: Explain Match Reasons
    LLM-->>LangChain: Match Explanations
    JobMatcher->>Database: Store Matches
    
    API-->>Client: Complete Analysis + Matches
```

## Component Responsibilities

### API Layer
- **FastAPI Application**: Request routing, validation, error handling
- **CV Routes**: CV upload, analysis, matching, recommendations
- **Jobs Routes**: Job CRUD operations
- **Middleware**: CORS, authentication, logging

### Service Layer
- **LangChain Service**: Core LLM interaction, prompt management
- **CV Parser**: Extract structured data from CV text using LLM
- **ATS Scorer**: Calculate ATS score based on multiple factors
- **Job Matcher**: Semantic + keyword matching for job recommendations
- **Recommendation Engine**: Generate personalized career advice

### Data Processing
- **Document Processor**: PDF/DOCX text extraction
- **Embeddings Service**: Generate vector embeddings for semantic search
- **FAISS Vector Store**: Fast similarity search for job matching

### Database Layer
- **Models**: CV, CVAnalysis, Job, JobMatch, Recommendation
- **Migrations**: Alembic for schema versioning

## Technology Stack Summary

| Layer | Technologies |
|-------|-------------|
| **API Framework** | FastAPI, Uvicorn |
| **AI/ML** | LangChain, OpenAI, Sentence Transformers |
| **Database** | PostgreSQL/MySQL, SQLAlchemy, Alembic |
| **Document Processing** | PyPDF2, python-docx |
| **Vector Search** | FAISS |
| **Validation** | Pydantic v2 |
| **Environment** | python-dotenv |

## Key Features

### 1. CV Analysis
- Extract personal information (name, contact, location)
- Parse professional summary
- Identify work experience with achievements
- Extract education details
- Categorize skills (technical, soft, certifications)

### 2. ATS Scoring
- Keyword density analysis
- Format and structure evaluation
- Section completeness check
- Experience relevance scoring
- Overall score (0-100) with improvement suggestions

### 3. Job Matching
- Semantic similarity using embeddings
- Skills overlap calculation
- Experience level matching
- Location and salary compatibility
- Ranked matches with explanations

### 4. Recommendations
- Skill gap analysis for target roles
- Learning path suggestions (courses, certifications)
- Career progression recommendations
- CV improvement tips
- Industry insights and trends

## Scalability Considerations

- **Async Processing**: Use FastAPI's async capabilities for I/O operations
- **Caching**: Cache LLM responses for similar queries
- **Batch Processing**: Support batch CV analysis
- **Rate Limiting**: Protect LLM API from overuse
- **Database Indexing**: Optimize queries with proper indexes
- **Vector Store**: FAISS for fast similarity search at scale
