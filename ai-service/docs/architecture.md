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
        CR[Chat Routes]
        MW[Middleware & CORS]
    end

    subgraph "Conversational AI Agents"
        JARVIS[Jarvis Agent<br/>Job Seeker Assistant]
        FRIDAY[Friday Agent<br/>Recruiter Assistant]
        BASE[Base Agent<br/>LangChain Tools]
        MEM[Agent Memory<br/>LangChain History]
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
    MW --> CR

    CR --> JARVIS
    CR --> FRIDAY
    JARVIS --> BASE
    FRIDAY --> BASE
    BASE --> MEM
    JARVIS --> MEM
    FRIDAY --> MEM

    CVR --> CVP
    CVR --> ATS
    CVR --> JM
    CVR --> RE

    JARVIS --> JM
    JARVIS --> RE
    FRIDAY --> JM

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
- **Chat Routes**: Conversational AI agent interactions
- **Middleware**: CORS, authentication, logging

### Conversational AI Agents (LangChain Agents)

The system includes two AI-powered conversational agents built with LangChain's agent architecture:

#### Jarvis Agent - Job Seeker Assistant
- **Purpose**: Help job seekers with career development
- **Capabilities**:
  - Job search and recommendations
  - Career advice and guidance
  - Interview preparation
  - Salary benchmarking and negotiation
  - CV/Resume optimization
- **Tools**: `search_jobs`, `get_career_advice`, `get_interview_tips`, `get_salary_info`, `review_cv`, `get_user_profile`

#### Friday Agent - Recruiter Assistant
- **Purpose**: Help recruiters find and evaluate talent
- **Capabilities**:
  - Candidate sourcing and search
  - Personalized outreach message generation
  - Candidate screening and evaluation
  - Interview coordination
- **Tools**: `search_candidates`, `generate_outreach`, `screen_candidate`, `plan_interview`, `get_company_info`

#### Agent Memory System
- **LangChain Integration**: Full compatibility with LangChain's message history
- **Conversation History**: Sliding window of recent messages with metadata
- **Context Accumulation**: Extract and remember entities (job titles, skills, locations)
- **Preference Learning**: Track user preferences across sessions
- **Database Persistence**: Optional SQL storage via `SQLChatMessageHistory`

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
| **AI/ML** | LangChain, LangChain Agents, OpenAI, Google Gemini, Sentence Transformers |
| **Conversational AI** | LangChain Agents, AgentExecutor, RunnableWithMessageHistory |
| **Memory** | LangChain Memory, SQLChatMessageHistory, Custom AgentMemory |
| **Database** | PostgreSQL/MySQL, SQLAlchemy, Alembic |
| **Document Processing** | PyPDF2, python-docx |
| **Vector Search** | FAISS (Facebook AI Similarity Search) |
| **Validation** | Pydantic v2 |
| **Environment** | python-dotenv |

## Conversational Agent Architecture

```mermaid
graph TB
    subgraph "Agent Layer"
        BA[BaseAgent]
        JA[JarvisAgent]
        FR[FridayAgent]
    end

    subgraph "LangChain Components"
        AE[AgentExecutor]
        TCA[create_tool_calling_agent]
        RMH[RunnableWithMessageHistory]
        TOOLS[Agent Tools]
    end

    subgraph "Memory System"
        AM[AgentMemory]
        LCH[LangChainChatHistory]
        SQL[SQLChatMessageHistory]
    end

    subgraph "Message Types"
        HM[HumanMessage]
        AIM[AIMessage]
        SM[SystemMessage]
    end

    JA --> BA
    FR --> BA
    BA --> AE
    BA --> TCA
    AE --> RMH
    RMH --> LCH
    LCH --> AM
    AM --> SQL
    AM --> HM
    AM --> AIM
    AM --> SM
    JA --> TOOLS
    FR --> TOOLS

    style BA fill:#f0e1ff
    style JA fill:#e1f5ff
    style FR fill:#ffe1f5
    style AM fill:#e1ffe1
```

### Agent Message Flow

```mermaid
sequenceDiagram
    participant User
    participant API
    participant Agent as Jarvis/Friday Agent
    participant Memory as AgentMemory
    participant LLM as LangChain LLM
    participant Tools as Agent Tools

    User->>API: POST /api/chat/message
    API->>Agent: process_message(message)
    Agent->>Memory: add_message("USER", message)
    Agent->>LLM: classify_intent(message)
    LLM-->>Agent: Intent + Confidence

    alt use_agent=True (LangChain Agent Mode)
        Agent->>Memory: get_langchain_history()
        Memory-->>Agent: LangChainChatHistory
        Agent->>LLM: invoke_agent(message, memory)
        LLM->>Tools: Call relevant tools
        Tools-->>LLM: Tool results
        LLM-->>Agent: Agent response
    else use_agent=False (Intent Routing Mode)
        Agent->>Agent: Route to handler by intent
        Agent->>LLM: Generate response
        LLM-->>Agent: Response text
    end

    Agent->>Memory: add_message("ASSISTANT", response)
    Agent-->>API: AgentResponse
    API-->>User: JSON Response
```

## Key Features

### 1. CV Analysis
- Extract personal information (name, contact, location)
- Parse professional summary
- Identify work experience with achievements
- Extract education details
- Categorize skills (technical, soft, certifications)

### 2. ATS (Applicant Tracking System) score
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
