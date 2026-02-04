# Integration Plan: JARVIS & Friday AI Features

## Executive Summary

This plan outlines the integration of conversational AI career agent features (similar to JARVISandjill.ai) into the existing "Reviewer" platform. The goal is to transform the current CV analysis tool into a full-fledged AI career companion that actively helps job seekers find opportunities and assists employers in sourcing candidates.

---

## Current State vs. Target State

### What We Have (Reviewer Platform)
- CV upload and parsing
- AI-powered CV analysis with ATS scoring
- Job posting management
- Basic job matching algorithm
- Career recommendations
- Interview scheduling

### What JARVIS & Friday Offers (Target Features)
- **Conversational job discovery** - Natural dialogue for job search
- **Proactive job matching** - 10,000+ new positions hourly
- **AI career coaching** - Salary benchmarking, mock interviews
- **Employer-side AI recruiter** - Candidate sourcing and outreach
- **Application assistance** - Hiring manager introductions

---

## Feature Integration Roadmap

### Phase 1: Conversational AI Foundation (2-3 weeks)

#### 1.1 Chat Interface & Agent Architecture

**New Components:**
```
ai-service/app/
├── agents/
│   ├── base_agent.py           # Base conversational agent class
│   ├── JARVIS_agent.py           # Job seeker assistant (JARVIS)
│   ├── jill_agent.py           # Recruiter assistant (Friday)
│   └── agent_memory.py         # Conversation memory management
├── services/
│   ├── conversation_service.py # Chat session management
│   └── intent_classifier.py    # User intent detection
```

**Database Schema Additions:**
```prisma
model Conversation {
  id            String   @id @default(cuid())
  userId        String
  agentType     AgentType @default(JARVIS)
  status        ConversationStatus @default(ACTIVE)
  context       Json?    // Stored conversation context
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  user          User     @relation(fields: [userId], references: [id])
  messages      Message[]

  @@index([userId])
}

model Message {
  id             String   @id @default(cuid())
  conversationId String
  role           MessageRole // USER, ASSISTANT, SYSTEM
  content        String   @db.Text
  metadata       Json?    // Intent, entities, suggestions
  createdAt      DateTime @default(now())

  conversation   Conversation @relation(fields: [conversationId], references: [id])

  @@index([conversationId])
}

enum AgentType {
  JARVIS    // Job seeker assistant
  FRIDAY    // Recruiter assistant
}

enum MessageRole {
  USER
  ASSISTANT
  SYSTEM
}

enum ConversationStatus {
  ACTIVE
  COMPLETED
  ARCHIVED
}
```

**API Endpoints:**
```
POST   /api/chat/start          # Start new conversation
POST   /api/chat/message        # Send message to agent
GET    /api/chat/history        # Get conversation history
POST   /api/chat/feedback       # Rate agent response
DELETE /api/chat/end            # End conversation
```

**Frontend Components:**
```
src/components/chat/
├── ChatInterface.tsx           # Main chat UI
├── ChatMessage.tsx             # Message bubble
├── ChatInput.tsx               # Input with suggestions
├── AgentAvatar.tsx             # JARVIS/Friday avatars
├── QuickActions.tsx            # Suggested actions
└── ChatSidebar.tsx             # Conversation list
```

---

### Phase 2: JARVIS - Job Seeker Agent (3-4 weeks)

#### 2.1 Conversational Job Discovery

**Features:**
- Natural language job search ("Find me remote Python jobs paying over $120k")
- Preference learning through conversation
- Personalized job recommendations based on CV + chat context
- Explanation of why jobs match or don't match

**Implementation:**

```python
# ai-service/app/agents/JARVIS_agent.py

class JARVISAgent:
    """AI Career Agent for Job Seekers"""

    def __init__(self, user_id: str, cv_data: dict):
        self.user_id = user_id
        self.cv_data = cv_data
        self.memory = AgentMemory(user_id)
        self.job_matcher = JobMatcherService()

    async def process_message(self, message: str) -> AgentResponse:
        """Process user message and generate response"""
        # 1. Classify intent
        intent = await self.classify_intent(message)

        # 2. Extract entities (salary, location, skills, etc.)
        entities = await self.extract_entities(message)

        # 3. Update user preferences
        await self.update_preferences(entities)

        # 4. Generate response based on intent
        if intent == "job_search":
            return await self.handle_job_search(entities)
        elif intent == "career_advice":
            return await self.handle_career_advice(message)
        elif intent == "interview_prep":
            return await self.handle_interview_prep(message)
        elif intent == "salary_info":
            return await self.handle_salary_query(entities)
        else:
            return await self.handle_general_query(message)

    async def handle_job_search(self, entities: dict) -> AgentResponse:
        """Search and recommend jobs conversationally"""
        # Build search criteria from conversation context
        criteria = self.build_search_criteria(entities)

        # Get matching jobs
        matches = await self.job_matcher.find_jobs(
            cv_id=self.cv_data["id"],
            criteria=criteria,
            top_n=5
        )

        # Generate conversational response
        response = await self.generate_job_response(matches)

        return AgentResponse(
            message=response,
            jobs=matches,
            suggestions=self.get_follow_up_suggestions()
        )
```

**Intent Classification Prompt:**
```python
INTENT_CLASSIFICATION_PROMPT = """
Classify the user's intent from their message.

Possible intents:
- job_search: Looking for job opportunities
- career_advice: Seeking career guidance or tips
- interview_prep: Preparing for interviews
- salary_info: Questions about salary/compensation
- cv_help: CV/resume improvement requests
- application_status: Checking application status
- general: General conversation or unclear intent

User message: {message}
Previous context: {context}

Respond with JSON: {"intent": "<intent>", "confidence": 0.0-1.0}
"""
```

#### 2.2 Career Coaching Features

**Salary Benchmarking:**
```python
class SalaryBenchmarkService:
    """Provides salary insights based on role, location, experience"""

    async def get_benchmark(
        self,
        role: str,
        location: str,
        experience_years: int,
        skills: List[str]
    ) -> SalaryBenchmark:
        """Get salary range for position"""
        # Query salary database or external API
        # Compare to user's current/expected salary
        # Generate insights and negotiation tips
        pass
```

**Mock Interview System:**
```python
class MockInterviewService:
    """Conducts AI-powered mock interviews"""

    async def start_interview(
        self,
        job_type: str,
        difficulty: str,
        focus_areas: List[str]
    ) -> InterviewSession:
        """Start a mock interview session"""
        pass

    async def ask_question(self, session_id: str) -> str:
        """Generate context-aware interview question"""
        pass

    async def evaluate_answer(
        self,
        session_id: str,
        answer: str
    ) -> InterviewFeedback:
        """Evaluate answer and provide feedback"""
        pass
```

**CV/LinkedIn Optimization:**
```python
class ProfileOptimizationService:
    """Optimizes CV and LinkedIn profiles"""

    async def optimize_cv(self, cv_id: str, target_role: str) -> CVOptimization:
        """Generate CV improvements for target role"""
        pass

    async def generate_linkedin_suggestions(
        self,
        cv_data: dict,
        target_role: str
    ) -> LinkedInSuggestions:
        """Generate LinkedIn profile optimization tips"""
        pass
```

---

### Phase 3: Friday - Recruiter Agent (3-4 weeks)

#### 3.1 Candidate Sourcing

**Features:**
- AI-powered candidate search from CV database
- Passive candidate identification
- Skills-based matching for job requirements
- Automated outreach message generation

**Implementation:**

```python
# ai-service/app/agents/jill_agent.py

class FridayAgent:
    """AI Recruiter Agent for Employers"""

    def __init__(self, employer_id: str, company_data: dict):
        self.employer_id = employer_id
        self.company_data = company_data
        self.candidate_matcher = CandidateMatcherService()

    async def find_candidates(
        self,
        job_id: str,
        criteria: dict
    ) -> List[CandidateMatch]:
        """Find matching candidates for a job"""
        # Search CV database
        # Score and rank candidates
        # Generate match explanations
        pass

    async def generate_outreach_message(
        self,
        candidate_id: str,
        job_id: str,
        tone: str = "professional"
    ) -> str:
        """Generate personalized outreach message"""
        pass

    async def screen_candidate(
        self,
        cv_id: str,
        job_requirements: dict
    ) -> ScreeningResult:
        """Pre-screen candidate against job requirements"""
        pass
```

**Database Additions:**
```prisma
model CandidateSearch {
  id           String   @id @default(cuid())
  employerId   String
  jobId        String?
  criteria     Json     // Search criteria
  results      Json     // Matched candidate IDs and scores
  createdAt    DateTime @default(now())

  employer     User     @relation(fields: [employerId], references: [id])
  job          Job?     @relation(fields: [jobId], references: [id])

  @@index([employerId])
}

model CandidateOutreach {
  id           String   @id @default(cuid())
  employerId   String
  candidateId  String
  jobId        String
  message      String   @db.Text
  status       OutreachStatus @default(PENDING)
  sentAt       DateTime?
  openedAt     DateTime?
  respondedAt  DateTime?
  createdAt    DateTime @default(now())

  @@index([employerId])
  @@index([candidateId])
}

enum OutreachStatus {
  PENDING
  SENT
  OPENED
  RESPONDED
  DECLINED
}
```

---

### Phase 4: Proactive Matching System (2-3 weeks)

#### 4.1 Real-Time Job Ingestion

**Features:**
- Aggregate jobs from multiple sources
- Real-time matching against user profiles
- Email/push notifications for relevant matches

**Implementation:**

```python
# ai-service/app/services/job_aggregator.py

class JobAggregatorService:
    """Aggregates and processes jobs from multiple sources"""

    async def ingest_jobs(self, source: str) -> int:
        """Ingest jobs from external source"""
        pass

    async def match_new_jobs(self, job_ids: List[str]) -> None:
        """Match new jobs against all active CVs"""
        pass

    async def notify_matches(self, matches: List[JobMatch]) -> None:
        """Send notifications for high-quality matches"""
        pass
```

**Background Job Processing:**
```python
# ai-service/app/workers/job_processor.py

class JobProcessorWorker:
    """Background worker for job processing"""

    async def run(self):
        """Main worker loop"""
        while True:
            # 1. Fetch new jobs from sources
            new_jobs = await self.aggregator.ingest_jobs()

            # 2. Process and normalize job data
            processed_jobs = await self.process_jobs(new_jobs)

            # 3. Run matching against active CVs
            matches = await self.matcher.batch_match(processed_jobs)

            # 4. Send notifications
            await self.notifier.send_batch(matches)

            await asyncio.sleep(3600)  # Run hourly
```

**Database Additions:**
```prisma
model JobSource {
  id          String   @id @default(cuid())
  name        String   @unique
  type        JobSourceType
  config      Json     // API keys, endpoints, etc.
  lastSync    DateTime?
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
}

model ExternalJob {
  id            String   @id @default(cuid())
  sourceId      String
  externalId    String   // ID from source
  title         String
  company       String
  location      String?
  salary        Json?    // {min, max, currency}
  description   String   @db.Text
  url           String
  postedAt      DateTime
  expiresAt     DateTime?
  processedAt   DateTime @default(now())

  source        JobSource @relation(fields: [sourceId], references: [id])

  @@unique([sourceId, externalId])
  @@index([postedAt])
}

enum JobSourceType {
  API
  RSS
  SCRAPER
  MANUAL
}
```

#### 4.2 Email Follow-ups

**Features:**
- Automated match explanation emails
- Weekly job digest
- Application status updates
- Career coaching tips

**Implementation:**

```python
# ai-service/app/services/email_service.py

class CareerEmailService:
    """Generates personalized career-related emails"""

    async def generate_match_email(
        self,
        user: User,
        job: Job,
        match: JobMatch
    ) -> Email:
        """Generate email explaining why a job matches"""
        prompt = f"""
        Generate a personalized email explaining why this job is a great match.

        Candidate: {user.firstName}
        Skills: {match.matched_skills}
        Experience: {match.experience_alignment}

        Job: {job.title} at {job.company}
        Match Score: {match.overall_score}%

        Key Strengths:
        {match.strengths}

        Write a warm, professional email that:
        1. Greets them by name
        2. Explains why this job matches their profile
        3. Highlights their competitive advantages
        4. Encourages them to apply
        5. Offers to help with their application
        """
        return await self.llm.generate(prompt)

    async def generate_weekly_digest(self, user_id: str) -> Email:
        """Generate weekly job digest email"""
        pass
```

---

### Phase 5: Advanced Features (4-6 weeks)

#### 5.1 Career Mode for Passive Job Seekers

**Features:**
- Market monitoring without active searching
- Salary trend tracking
- Opportunity alerts only for exceptional matches
- Career planning tools

```python
class CareerModeService:
    """Features for passive job seekers"""

    async def set_career_mode(
        self,
        user_id: str,
        preferences: CareerModePreferences
    ) -> None:
        """Enable career mode with preferences"""
        # Set minimum match threshold (e.g., 90%+)
        # Configure notification frequency
        # Set salary expectations
        pass

    async def track_market_trends(
        self,
        user_id: str
    ) -> MarketInsights:
        """Track market trends for user's skills"""
        pass
```

#### 5.2 Application Assistance

**Features:**
- Cover letter generation tailored to job
- Application tracking
- Hiring manager research
- Company culture insights

```python
class ApplicationAssistantService:
    """Helps users with job applications"""

    async def generate_cover_letter(
        self,
        cv_id: str,
        job_id: str,
        tone: str = "professional"
    ) -> str:
        """Generate tailored cover letter"""
        pass

    async def research_company(
        self,
        company_name: str
    ) -> CompanyInsights:
        """Research company for interview prep"""
        pass

    async def find_hiring_manager(
        self,
        job_id: str
    ) -> Optional[HiringManager]:
        """Try to identify hiring manager"""
        pass
```

#### 5.3 Salary Negotiation Practice

**Features:**
- Role-play salary negotiations
- Market data integration
- Negotiation strategy coaching
- Offer comparison tools

```python
class NegotiationCoachService:
    """Helps users with salary negotiations"""

    async def start_practice_session(
        self,
        user_id: str,
        scenario: NegotiationScenario
    ) -> Session:
        """Start salary negotiation practice"""
        pass

    async def evaluate_response(
        self,
        session_id: str,
        response: str
    ) -> NegotiationFeedback:
        """Evaluate negotiation response"""
        pass

    async def compare_offers(
        self,
        offers: List[JobOffer]
    ) -> OfferComparison:
        """Compare multiple job offers"""
        pass
```

---

## Technical Architecture

### System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                         FRONTEND (Next.js)                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────────┐  │
│  │ Chat UI      │  │ Dashboard    │  │ Job Search / Matching    │  │
│  │ (JARVIS/Friday)  │  │ Analytics    │  │ Application Tracker      │  │
│  └──────┬───────┘  └──────┬───────┘  └────────────┬─────────────┘  │
└─────────┼─────────────────┼────────────────────────┼────────────────┘
          │                 │                        │
          ▼                 ▼                        ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      API GATEWAY (Next.js API Routes)               │
│  /api/chat/*    /api/analytics/*    /api/jobs/*    /api/cv/*       │
└─────────────────────────────────┬───────────────────────────────────┘
                                  │
          ┌───────────────────────┼───────────────────────┐
          │                       │                       │
          ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────────┐
│  AGENT SERVICE  │    │  MATCHING SVC   │    │  BACKGROUND WORKERS │
│  (JARVIS & Friday)  │    │  (Job/Candidate)│    │  (Job Aggregation)  │
│                 │    │                 │    │                     │
│  - Chat Engine  │    │  - Job Matcher  │    │  - Job Ingestion    │
│  - Intent NLU   │    │  - CV Matcher   │    │  - Email Sender     │
│  - Memory Mgmt  │    │  - ATS Scoring  │    │  - Notification     │
└────────┬────────┘    └────────┬────────┘    └──────────┬──────────┘
         │                      │                        │
         └──────────────────────┼────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│                        DATA LAYER                                   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────────┐  │
│  │ PostgreSQL   │  │ Redis        │  │ Vector Store (FAISS)     │  │
│  │ (Primary DB) │  │ (Cache/Queue)│  │ (Semantic Search)        │  │
│  └──────────────┘  └──────────────┘  └──────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
```

### Tech Stack Additions

| Component | Technology | Purpose |
|-----------|------------|---------|
| Chat Backend | LangChain + LangGraph | Conversational agent orchestration |
| Message Queue | Redis / Celery | Background job processing |
| Vector Store | FAISS / Pinecone | Semantic search for jobs/candidates |
| Email Service | SendGrid / AWS SES | Transactional emails |
| Real-time | WebSockets / SSE | Live chat updates |
| Caching | Redis | Session state, rate limiting |

---

## Database Schema Summary

### New Tables Required

| Table | Purpose |
|-------|---------|
| `Conversation` | Chat session tracking |
| `Message` | Chat message history |
| `UserPreferences` | Career preferences learned from chat |
| `JobSource` | External job board configurations |
| `ExternalJob` | Aggregated external jobs |
| `CandidateSearch` | Employer search history |
| `CandidateOutreach` | Outreach message tracking |
| `MockInterview` | Mock interview sessions |
| `SalaryBenchmark` | Salary data cache |

---

## API Endpoints Summary

### Chat & Agent APIs
```
POST   /api/chat/start              # Start conversation with JARVIS/Friday
POST   /api/chat/message            # Send message
GET    /api/chat/history/:id        # Get conversation history
POST   /api/chat/feedback           # Rate response
DELETE /api/chat/:id                # End conversation
```

### Career Coaching APIs
```
POST   /api/coaching/mock-interview/start    # Start mock interview
POST   /api/coaching/mock-interview/answer   # Submit answer
GET    /api/coaching/mock-interview/feedback # Get feedback
POST   /api/coaching/salary-benchmark        # Get salary data
POST   /api/coaching/cover-letter            # Generate cover letter
POST   /api/coaching/linkedin-optimize       # Get LinkedIn tips
```

### Recruiter APIs (Friday)
```
POST   /api/recruiter/search               # Search candidates
POST   /api/recruiter/outreach             # Generate outreach
POST   /api/recruiter/outreach/send        # Send outreach
GET    /api/recruiter/outreach/stats       # Outreach analytics
POST   /api/recruiter/screen               # Screen candidate
```

### Job Aggregation APIs
```
GET    /api/jobs/external                  # List external jobs
POST   /api/jobs/external/sync             # Trigger sync
GET    /api/jobs/market-trends             # Market insights
```

---

## Implementation Priority

### High Priority (MVP)
1. Chat interface with JARVIS agent
2. Conversational job search
3. Basic career coaching (CV tips)
4. Email notifications for matches

### Medium Priority
5. Friday recruiter agent
6. Mock interview system
7. Salary benchmarking
8. Job aggregation from external sources

### Lower Priority (Nice-to-have)
9. LinkedIn optimization
10. Salary negotiation practice
11. Hiring manager research
12. Company culture insights

---

## Estimated Effort

| Phase | Duration | Key Deliverables |
|-------|----------|------------------|
| Phase 1 | 2-3 weeks | Chat infrastructure, agent framework |
| Phase 2 | 3-4 weeks | JARVIS agent, job search, career coaching |
| Phase 3 | 3-4 weeks | Friday agent, candidate sourcing |
| Phase 4 | 2-3 weeks | Job aggregation, email system |
| Phase 5 | 4-6 weeks | Advanced features, polish |

**Total: 14-20 weeks for full implementation**

---

## Next Steps

1. **Review and approve this plan**
2. **Set up development environment** for Phase 1
3. **Create database migrations** for new schema
4. **Implement chat infrastructure**
5. **Build JARVIS agent MVP**
6. **Iterate based on user feedback**

---

## Questions for Clarification

1. **External job sources**: Which job boards should we prioritize integrating? (LinkedIn, Indeed, Glassdoor, etc.)
2. **Email provider**: Preference for SendGrid, AWS SES, or other?
3. **Real-time requirements**: WebSockets or Server-Sent Events for chat?
4. **Hosting**: Current deployment target? (Vercel, AWS, self-hosted)
5. **Budget for external APIs**: Salary data APIs, job board APIs?
