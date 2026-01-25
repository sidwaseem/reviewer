# CV Review Application - System Architecture

## Document Information

| Attribute | Value |
|-----------|-------|
| Version | 1.0.0 |
| Created | 2026-01-20 |
| Author | System Architect Agent |
| Status | Draft |

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [System Overview](#2-system-overview)
3. [Architecture Principles](#3-architecture-principles)
4. [System Components](#4-system-components)
5. [Data Flow Architecture](#5-data-flow-architecture)
6. [API Endpoint Structure](#6-api-endpoint-structure)
7. [Database Design](#7-database-design)
8. [AI Integration Architecture](#8-ai-integration-architecture)
9. [Security Architecture](#9-security-architecture)
10. [Deployment Architecture](#10-deployment-architecture)
11. [Scalability Considerations](#11-scalability-considerations)
12. [Technology Stack Details](#12-technology-stack-details)

---

## 1. Executive Summary

The CV Review Application is an AI-powered platform that connects job seekers with employers through intelligent CV analysis and job matching. The system leverages OpenAI GPT-4 for document analysis, skills extraction, and job description generation, providing a comprehensive recruitment solution.

### Key Features

- **CV Upload & Analysis**: Support for PDF, DOCX, and TXT formats with AI-powered parsing
- **Skills Extraction**: Automated identification and categorization of candidate skills
- **Job Matching**: Intelligent algorithm matching candidates to relevant positions
- **Employer Portal**: Job posting management with AI-assisted description generation
- **Analytics Dashboard**: Insights for both candidates and employers

---

## 2. System Overview

### High-Level Architecture Diagram (Textual Description)

```
+-----------------------------------------------------------------------------------+
|                                   CLIENT LAYER                                      |
|  +------------------+  +------------------+  +------------------+                   |
|  |   Web Browser    |  |   Mobile Web     |  |   Admin Panel    |                   |
|  |  (Next.js SSR)   |  |   (Responsive)   |  |   (Dashboard)    |                   |
|  +--------+---------+  +--------+---------+  +--------+---------+                   |
+-----------|----------------------|----------------------|--------------------------+
            |                      |                      |
            v                      v                      v
+-----------------------------------------------------------------------------------+
|                              APPLICATION LAYER                                      |
|  +-----------------------------------------------------------------------------+   |
|  |                         Next.js 14 Application                               |   |
|  |  +------------------+  +------------------+  +------------------+            |   |
|  |  |   App Router     |  |   API Routes     |  |   Server        |            |   |
|  |  |   (Pages/UI)     |  |   (/api/*)       |  |   Components    |            |   |
|  |  +------------------+  +--------+---------+  +------------------+            |   |
|  +----------------------------------|-----------------------------------------+   |
+-------------------------------------|---------------------------------------------+
                                      |
            +-------------------------+-------------------------+
            |                         |                         |
            v                         v                         v
+------------------+     +------------------+     +------------------+
|   Python AI      |     |    PostgreSQL    |     |   File Storage   |
|   Microservice   |     |    Database      |     |   (AWS S3/Local) |
|   (FastAPI)      |     |    (Prisma)      |     |                  |
+--------+---------+     +------------------+     +------------------+
         |
         v
+------------------+
|   OpenAI API     |
|   (GPT-4)        |
+------------------+
```

### Component Interaction Flow

1. **User Interface** -> Next.js App Router handles routing and renders UI
2. **API Requests** -> Next.js API Routes process business logic
3. **AI Processing** -> Python microservice handles complex AI operations
4. **Data Persistence** -> PostgreSQL stores all application data
5. **File Storage** -> AWS S3 or local storage for CV documents

---

## 3. Architecture Principles

### 3.1 Design Principles

| Principle | Description |
|-----------|-------------|
| **Separation of Concerns** | Clear boundaries between UI, API, AI, and data layers |
| **Microservice Ready** | Python AI service can scale independently |
| **API-First Design** | All functionality exposed through well-defined APIs |
| **Security by Default** | Authentication, authorization, and data encryption throughout |
| **Scalability** | Horizontal scaling support for all components |
| **Observability** | Comprehensive logging, monitoring, and tracing |

### 3.2 Technology Selection Rationale

| Technology | Rationale |
|------------|-----------|
| **Next.js 14** | Server-side rendering, API routes, excellent DX, TypeScript support |
| **TypeScript** | Type safety, better maintainability, reduced runtime errors |
| **TailwindCSS** | Rapid UI development, consistent design system, small bundle size |
| **PostgreSQL** | ACID compliance, JSON support, robust querying, production-proven |
| **Prisma ORM** | Type-safe database queries, migrations, excellent TypeScript integration |
| **Python/FastAPI** | Best-in-class ML libraries, async support, OpenAI SDK optimization |
| **OpenAI GPT-4** | State-of-the-art NLP, reliable API, excellent document understanding |

---

## 4. System Components

### 4.1 Frontend Components

```
src/
├── app/                          # Next.js App Router
│   ├── (auth)/                   # Authentication routes group
│   │   ├── login/
│   │   ├── register/
│   │   └── forgot-password/
│   ├── (candidate)/              # Candidate portal routes
│   │   ├── dashboard/
│   │   ├── cv/
│   │   │   ├── upload/
│   │   │   └── analysis/
│   │   ├── jobs/
│   │   │   ├── browse/
│   │   │   └── matches/
│   │   └── profile/
│   ├── (employer)/               # Employer portal routes
│   │   ├── dashboard/
│   │   ├── jobs/
│   │   │   ├── create/
│   │   │   ├── [id]/
│   │   │   └── ai-generator/
│   │   ├── candidates/
│   │   │   ├── search/
│   │   │   └── [id]/
│   │   └── settings/
│   ├── api/                      # API Routes
│   │   ├── auth/
│   │   ├── cv/
│   │   ├── jobs/
│   │   ├── matching/
│   │   └── ai/
│   ├── layout.tsx
│   └── page.tsx
├── components/                   # Reusable UI components
│   ├── ui/                       # Base UI components (shadcn/ui)
│   ├── forms/                    # Form components
│   ├── layouts/                  # Layout components
│   └── features/                 # Feature-specific components
├── lib/                          # Utility functions and configs
│   ├── prisma.ts
│   ├── auth.ts
│   ├── ai-client.ts
│   └── utils.ts
├── hooks/                        # Custom React hooks
├── types/                        # TypeScript type definitions
└── styles/                       # Global styles
```

### 4.2 Backend Components

#### Next.js API Routes Structure

```
app/api/
├── auth/
│   ├── [...nextauth]/route.ts    # NextAuth.js handler
│   ├── register/route.ts
│   └── verify-email/route.ts
├── cv/
│   ├── upload/route.ts           # CV file upload
│   ├── [id]/route.ts             # Individual CV operations
│   ├── [id]/analysis/route.ts    # Get CV analysis
│   └── parse/route.ts            # Trigger CV parsing
├── jobs/
│   ├── route.ts                  # List/Create jobs
│   ├── [id]/route.ts             # Individual job CRUD
│   ├── [id]/applicants/route.ts  # Job applicants
│   └── generate/route.ts         # AI job description generator
├── matching/
│   ├── candidates/route.ts       # Match candidates to job
│   └── jobs/route.ts             # Match jobs to candidate
├── ai/
│   ├── analyze/route.ts          # Proxy to Python service
│   ├── skills/route.ts           # Skills extraction
│   └── generate/route.ts         # Content generation
└── webhooks/
    └── stripe/route.ts           # Payment webhooks (future)
```

### 4.3 Python AI Microservice

```
ai-service/
├── app/
│   ├── main.py                   # FastAPI application entry
│   ├── api/
│   │   ├── __init__.py
│   │   ├── routes/
│   │   │   ├── cv_analysis.py    # CV analysis endpoints
│   │   │   ├── job_matching.py   # Matching algorithm
│   │   │   ├── skills.py         # Skills extraction
│   │   │   └── generation.py     # Content generation
│   │   └── deps.py               # Dependencies
│   ├── core/
│   │   ├── config.py             # Configuration
│   │   ├── security.py           # API key validation
│   │   └── logging.py            # Logging setup
│   ├── services/
│   │   ├── openai_service.py     # OpenAI API wrapper
│   │   ├── document_parser.py    # PDF/DOCX/TXT parsing
│   │   ├── skills_extractor.py   # Skills identification
│   │   ├── cv_analyzer.py        # CV analysis logic
│   │   └── job_matcher.py        # Matching algorithm
│   ├── models/
│   │   ├── cv.py                 # CV data models
│   │   ├── job.py                # Job data models
│   │   └── skills.py             # Skills taxonomy
│   └── utils/
│       ├── text_processing.py    # Text utilities
│       └── embeddings.py         # Vector embeddings
├── tests/
├── requirements.txt
├── Dockerfile
└── docker-compose.yml
```

---

## 5. Data Flow Architecture

### 5.1 CV Upload and Analysis Flow

```
[User] --> [Upload Form] --> [Next.js API: /api/cv/upload]
                                    |
                                    v
                            [Validate File Type]
                            (PDF/DOCX/TXT check)
                                    |
                                    v
                            [Store File: S3/Local]
                                    |
                                    v
                            [Create CV Record in DB]
                            (status: 'uploaded')
                                    |
                                    v
                            [Queue Analysis Job]
                                    |
                                    v
    +------------------------------|-------------------------------+
    |                    Python AI Service                          |
    |   [Parse Document] --> [Extract Text] --> [Send to GPT-4]    |
    |                                                   |           |
    |   [Skills Extraction] <-- [Analysis Response] <---+           |
    |           |                       |                           |
    |           v                       v                           |
    |   [Categorize Skills]    [Generate Summary]                   |
    |           |                       |                           |
    |           +----------+------------+                           |
    |                      |                                        |
    +----------------------|----------------------------------------+
                           v
                    [Update DB Record]
                    (status: 'analyzed')
                           |
                           v
                    [Notify User]
                    (WebSocket/Email)
                           |
                           v
                    [Display Results]
```

### 5.2 Job Matching Flow

```
[Trigger: New CV Analyzed OR New Job Posted]
                    |
                    v
            [Fetch Candidate Profile]
            (Skills, Experience, Preferences)
                    |
                    v
            [Fetch Active Jobs]
            (Requirements, Location, etc.)
                    |
                    v
    +---------------|----------------+
    |    Matching Algorithm          |
    |                                |
    |  1. Skills Match Score         |
    |     (Weighted comparison)      |
    |                                |
    |  2. Experience Match Score     |
    |     (Years, level alignment)   |
    |                                |
    |  3. Location Score             |
    |     (Remote, distance calc)    |
    |                                |
    |  4. Preference Alignment       |
    |     (Salary, industry, etc.)   |
    |                                |
    |  5. AI Semantic Matching       |
    |     (GPT-4 embeddings)         |
    |                                |
    +---------------|----------------+
                    |
                    v
            [Calculate Final Score]
            (Weighted aggregate)
                    |
                    v
            [Store Match Results]
                    |
                    v
            [Return Top Matches]
            (Sorted by score)
```

### 5.3 AI Job Description Generation Flow

```
[Employer] --> [Job Creation Form] --> [Click "Generate with AI"]
                                              |
                                              v
                                    [Collect Input Data]
                                    - Job title
                                    - Department
                                    - Key responsibilities
                                    - Required skills
                                    - Experience level
                                    - Company culture keywords
                                              |
                                              v
                                    [Next.js API: /api/jobs/generate]
                                              |
                                              v
                              +---------------|----------------+
                              |    Python AI Service           |
                              |                                |
                              |  [Build Prompt Template]       |
                              |         |                      |
                              |         v                      |
                              |  [Call GPT-4 API]              |
                              |  (Temperature: 0.7)            |
                              |         |                      |
                              |         v                      |
                              |  [Post-process Response]       |
                              |  - Format sections             |
                              |  - Validate content            |
                              |  - Apply brand voice           |
                              +---------------|----------------+
                                              |
                                              v
                                    [Return Generated Content]
                                              |
                                              v
                                    [Employer Review/Edit]
                                              |
                                              v
                                    [Save Job Posting]
```

---

## 6. API Endpoint Structure

### 6.1 Authentication Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/auth/register` | Register new user | No |
| POST | `/api/auth/login` | User login | No |
| POST | `/api/auth/logout` | User logout | Yes |
| POST | `/api/auth/forgot-password` | Request password reset | No |
| POST | `/api/auth/reset-password` | Reset password with token | No |
| GET | `/api/auth/me` | Get current user | Yes |
| PATCH | `/api/auth/me` | Update current user | Yes |

### 6.2 CV Management Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/cv/upload` | Upload CV file | Yes (Candidate) |
| GET | `/api/cv` | List user's CVs | Yes (Candidate) |
| GET | `/api/cv/:id` | Get CV details | Yes (Owner) |
| DELETE | `/api/cv/:id` | Delete CV | Yes (Owner) |
| GET | `/api/cv/:id/analysis` | Get CV analysis | Yes (Owner) |
| POST | `/api/cv/:id/reanalyze` | Trigger re-analysis | Yes (Owner) |
| GET | `/api/cv/:id/download` | Download CV file | Yes (Owner) |

### 6.3 Job Management Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/jobs` | Create job posting | Yes (Employer) |
| GET | `/api/jobs` | List jobs (with filters) | No |
| GET | `/api/jobs/:id` | Get job details | No |
| PATCH | `/api/jobs/:id` | Update job | Yes (Owner) |
| DELETE | `/api/jobs/:id` | Delete job | Yes (Owner) |
| POST | `/api/jobs/:id/apply` | Apply to job | Yes (Candidate) |
| GET | `/api/jobs/:id/applicants` | Get job applicants | Yes (Owner) |
| POST | `/api/jobs/generate` | AI-generate job description | Yes (Employer) |

### 6.4 Matching Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/matching/jobs` | Get matching jobs for candidate | Yes (Candidate) |
| GET | `/api/matching/candidates` | Get matching candidates for job | Yes (Employer) |
| POST | `/api/matching/calculate` | Calculate match score | Yes |
| GET | `/api/matching/insights/:id` | Get match insights | Yes |

### 6.5 AI Service Endpoints (Internal)

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/ai/analyze` | Analyze CV content | API Key |
| POST | `/api/ai/extract-skills` | Extract skills from text | API Key |
| POST | `/api/ai/generate-description` | Generate job description | API Key |
| POST | `/api/ai/match-score` | Calculate semantic match | API Key |

### 6.6 API Response Format

```typescript
// Success Response
{
  "success": true,
  "data": { /* response data */ },
  "meta": {
    "timestamp": "2026-01-20T12:00:00Z",
    "requestId": "req_abc123"
  }
}

// Error Response
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable error message",
    "details": [ /* field-specific errors */ ]
  },
  "meta": {
    "timestamp": "2026-01-20T12:00:00Z",
    "requestId": "req_abc123"
  }
}

// Paginated Response
{
  "success": true,
  "data": [ /* array of items */ ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "totalPages": 8
  },
  "meta": { /* ... */ }
}
```

---

## 7. Database Design

### 7.1 Entity Relationship Diagram (Textual)

```
+------------------+       +------------------+       +------------------+
|      User        |       |    CVDocument    |       |   CVAnalysis     |
+------------------+       +------------------+       +------------------+
| id (PK)          |<----->| id (PK)          |<----->| id (PK)          |
| email            |  1:N  | userId (FK)      |  1:1  | cvId (FK)        |
| passwordHash     |       | fileName         |       | summary          |
| role             |       | fileUrl          |       | experienceYears  |
| emailVerified    |       | fileType         |       | educationLevel   |
| createdAt        |       | fileSize         |       | rawText          |
| updatedAt        |       | status           |       | structuredData   |
+------------------+       | uploadedAt       |       | aiModel          |
        |                  | parsedAt         |       | analyzedAt       |
        |                  +------------------+       +------------------+
        |                          |                         |
        |                          |                         |
        v                          v                         v
+------------------+       +------------------+       +------------------+
|  CandidateProfile|       |    Skill         |       |   CVSkill        |
+------------------+       +------------------+       +------------------+
| id (PK)          |       | id (PK)          |<----->| id (PK)          |
| userId (FK)      |       | name             |  1:N  | analysisId (FK)  |
| headline         |       | category         |       | skillId (FK)     |
| bio              |       | aliases          |       | proficiency      |
| location         |       | isVerified       |       | yearsExperience  |
| preferredRoles   |       | createdAt        |       | context          |
| salaryExpectation|       +------------------+       +------------------+
| remotePreference |
| availableFrom    |
+------------------+
        |
        |
        v
+------------------+       +------------------+       +------------------+
|   Employer       |       |    JobPosting    |       |  JobRequirement  |
+------------------+       +------------------+       +------------------+
| id (PK)          |<----->| id (PK)          |<----->| id (PK)          |
| userId (FK)      |  1:N  | employerId (FK)  |  1:N  | jobId (FK)       |
| companyName      |       | title            |       | skillId (FK)     |
| companyLogo      |       | description      |       | importance       |
| industry         |       | location         |       | minYears         |
| companySize      |       | remotePolicy     |       +------------------+
| website          |       | salaryMin        |
| description      |       | salaryMax        |
+------------------+       | experienceLevel  |
                           | status           |
                           | aiGenerated      |
                           | publishedAt      |
                           | expiresAt        |
                           +------------------+
                                   |
                                   |
                                   v
+------------------+       +------------------+       +------------------+
|  Application     |       |   MatchResult    |       |   Notification   |
+------------------+       +------------------+       +------------------+
| id (PK)          |       | id (PK)          |       | id (PK)          |
| candidateId (FK) |       | cvId (FK)        |       | userId (FK)      |
| jobId (FK)       |       | jobId (FK)       |       | type             |
| cvId (FK)        |       | overallScore     |       | title            |
| coverLetter      |       | skillsScore      |       | message          |
| status           |       | experienceScore  |       | data             |
| appliedAt        |       | locationScore    |       | read             |
| updatedAt        |       | semanticScore    |       | createdAt        |
+------------------+       | breakdown        |       +------------------+
                           | calculatedAt     |
                           +------------------+
```

### 7.2 Prisma Schema

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum UserRole {
  CANDIDATE
  EMPLOYER
  ADMIN
}

enum CVStatus {
  UPLOADED
  PARSING
  PARSED
  ANALYZING
  ANALYZED
  ERROR
}

enum JobStatus {
  DRAFT
  PUBLISHED
  PAUSED
  CLOSED
  EXPIRED
}

enum ApplicationStatus {
  PENDING
  REVIEWED
  SHORTLISTED
  REJECTED
  INTERVIEWED
  OFFERED
  HIRED
  WITHDRAWN
}

enum RemotePolicy {
  ONSITE
  HYBRID
  REMOTE
  FLEXIBLE
}

enum ExperienceLevel {
  ENTRY
  JUNIOR
  MID
  SENIOR
  LEAD
  EXECUTIVE
}

enum SkillProficiency {
  BEGINNER
  INTERMEDIATE
  ADVANCED
  EXPERT
}

enum RequirementImportance {
  REQUIRED
  PREFERRED
  NICE_TO_HAVE
}

// ========== USER & AUTH ==========

model User {
  id               String    @id @default(cuid())
  email            String    @unique
  passwordHash     String
  role             UserRole  @default(CANDIDATE)
  emailVerified    Boolean   @default(false)
  verificationToken String?
  resetToken       String?
  resetTokenExpiry DateTime?
  createdAt        DateTime  @default(now())
  updatedAt        DateTime  @updatedAt

  candidateProfile CandidateProfile?
  employer         Employer?
  cvDocuments      CVDocument[]
  notifications    Notification[]
  sessions         Session[]

  @@index([email])
  @@index([role])
}

model Session {
  id           String   @id @default(cuid())
  userId       String
  token        String   @unique
  expiresAt    DateTime
  userAgent    String?
  ipAddress    String?
  createdAt    DateTime @default(now())

  user         User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([token])
}

// ========== CANDIDATE ==========

model CandidateProfile {
  id                String    @id @default(cuid())
  userId            String    @unique
  headline          String?
  bio               String?
  location          String?
  preferredRoles    String[]
  salaryExpectation Int?
  salaryCurrency    String    @default("USD")
  remotePreference  RemotePolicy?
  availableFrom     DateTime?
  linkedinUrl       String?
  portfolioUrl      String?
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt

  user              User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  applications      Application[]

  @@index([userId])
  @@index([location])
}

// ========== CV DOCUMENTS ==========

model CVDocument {
  id          String    @id @default(cuid())
  userId      String
  fileName    String
  fileUrl     String
  fileType    String    // pdf, docx, txt
  fileSize    Int       // bytes
  status      CVStatus  @default(UPLOADED)
  isPrimary   Boolean   @default(false)
  uploadedAt  DateTime  @default(now())
  parsedAt    DateTime?
  errorMessage String?

  user        User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  analysis    CVAnalysis?
  applications Application[]
  matchResults MatchResult[]

  @@index([userId])
  @@index([status])
}

model CVAnalysis {
  id              String    @id @default(cuid())
  cvId            String    @unique
  summary         String    @db.Text
  experienceYears Float?
  educationLevel  String?
  rawText         String    @db.Text
  structuredData  Json      // Parsed CV sections
  aiModel         String    // e.g., "gpt-4-turbo"
  tokensUsed      Int?
  confidence      Float?
  analyzedAt      DateTime  @default(now())

  cv              CVDocument @relation(fields: [cvId], references: [id], onDelete: Cascade)
  skills          CVSkill[]

  @@index([cvId])
}

model CVSkill {
  id              String    @id @default(cuid())
  analysisId      String
  skillId         String
  proficiency     SkillProficiency @default(INTERMEDIATE)
  yearsExperience Float?
  context         String?   // Where skill was mentioned
  confidence      Float     @default(0.8)

  analysis        CVAnalysis @relation(fields: [analysisId], references: [id], onDelete: Cascade)
  skill           Skill      @relation(fields: [skillId], references: [id])

  @@unique([analysisId, skillId])
  @@index([analysisId])
  @@index([skillId])
}

// ========== SKILLS TAXONOMY ==========

model Skill {
  id          String    @id @default(cuid())
  name        String    @unique
  category    String    // e.g., "Programming", "Soft Skills", "Tools"
  aliases     String[]  // Alternative names
  parentId    String?   // For hierarchical skills
  isVerified  Boolean   @default(true)
  createdAt   DateTime  @default(now())

  parent      Skill?    @relation("SkillHierarchy", fields: [parentId], references: [id])
  children    Skill[]   @relation("SkillHierarchy")
  cvSkills    CVSkill[]
  jobRequirements JobRequirement[]

  @@index([category])
  @@index([name])
}

// ========== EMPLOYER ==========

model Employer {
  id            String    @id @default(cuid())
  userId        String    @unique
  companyName   String
  companyLogo   String?
  industry      String?
  companySize   String?   // e.g., "1-10", "11-50", "51-200"
  website       String?
  description   String?   @db.Text
  location      String?
  foundedYear   Int?
  isVerified    Boolean   @default(false)
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  user          User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  jobPostings   JobPosting[]

  @@index([userId])
  @@index([companyName])
}

// ========== JOB POSTINGS ==========

model JobPosting {
  id              String    @id @default(cuid())
  employerId      String
  title           String
  description     String    @db.Text
  location        String?
  remotePolicy    RemotePolicy @default(ONSITE)
  salaryMin       Int?
  salaryMax       Int?
  salaryCurrency  String    @default("USD")
  salaryPeriod    String    @default("yearly") // yearly, monthly, hourly
  experienceLevel ExperienceLevel
  employmentType  String    @default("full-time") // full-time, part-time, contract
  department      String?
  status          JobStatus @default(DRAFT)
  aiGenerated     Boolean   @default(false)
  viewCount       Int       @default(0)
  applicationCount Int      @default(0)
  publishedAt     DateTime?
  expiresAt       DateTime?
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt

  employer        Employer  @relation(fields: [employerId], references: [id], onDelete: Cascade)
  requirements    JobRequirement[]
  applications    Application[]
  matchResults    MatchResult[]

  @@index([employerId])
  @@index([status])
  @@index([location])
  @@index([experienceLevel])
  @@index([publishedAt])
}

model JobRequirement {
  id          String    @id @default(cuid())
  jobId       String
  skillId     String
  importance  RequirementImportance @default(REQUIRED)
  minYears    Float?
  description String?

  job         JobPosting @relation(fields: [jobId], references: [id], onDelete: Cascade)
  skill       Skill      @relation(fields: [skillId], references: [id])

  @@unique([jobId, skillId])
  @@index([jobId])
  @@index([skillId])
}

// ========== APPLICATIONS ==========

model Application {
  id            String    @id @default(cuid())
  candidateId   String
  jobId         String
  cvId          String
  coverLetter   String?   @db.Text
  status        ApplicationStatus @default(PENDING)
  notes         String?   @db.Text  // Employer notes
  appliedAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  candidate     CandidateProfile @relation(fields: [candidateId], references: [id])
  job           JobPosting @relation(fields: [jobId], references: [id], onDelete: Cascade)
  cv            CVDocument @relation(fields: [cvId], references: [id])

  @@unique([candidateId, jobId])
  @@index([candidateId])
  @@index([jobId])
  @@index([status])
}

// ========== MATCHING ==========

model MatchResult {
  id              String    @id @default(cuid())
  cvId            String
  jobId           String
  overallScore    Float     // 0-100
  skillsScore     Float     // 0-100
  experienceScore Float     // 0-100
  locationScore   Float     // 0-100
  semanticScore   Float     // 0-100 (AI embedding similarity)
  breakdown       Json      // Detailed scoring breakdown
  calculatedAt    DateTime  @default(now())

  cv              CVDocument @relation(fields: [cvId], references: [id], onDelete: Cascade)
  job             JobPosting @relation(fields: [jobId], references: [id], onDelete: Cascade)

  @@unique([cvId, jobId])
  @@index([cvId])
  @@index([jobId])
  @@index([overallScore])
}

// ========== NOTIFICATIONS ==========

model Notification {
  id          String    @id @default(cuid())
  userId      String
  type        String    // e.g., "cv_analyzed", "new_match", "application_update"
  title       String
  message     String
  data        Json?     // Additional data
  read        Boolean   @default(false)
  createdAt   DateTime  @default(now())

  user        User      @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([read])
  @@index([createdAt])
}
```

---

## 8. AI Integration Architecture

### 8.1 OpenAI API Integration

```
+------------------------------------------------------------------+
|                    AI Integration Layer                           |
+------------------------------------------------------------------+
|                                                                    |
|  +------------------+     +------------------+                     |
|  |  Next.js API     |     |  Python Service  |                     |
|  |  (Proxy Layer)   |<--->|  (AI Processing) |                     |
|  +--------+---------+     +--------+---------+                     |
|           |                        |                               |
|           |    Internal API        |                               |
|           |    (REST/gRPC)         |                               |
|           |                        |                               |
|           v                        v                               |
|  +------------------+     +------------------+                     |
|  |  Rate Limiter    |     |  OpenAI Service  |                     |
|  |  & Queue         |     |  Wrapper         |                     |
|  +------------------+     +--------+---------+                     |
|                                    |                               |
|                                    v                               |
|                           +------------------+                     |
|                           |   OpenAI API     |                     |
|                           |   (GPT-4)        |                     |
|                           +------------------+                     |
+------------------------------------------------------------------+
```

### 8.2 AI Service Functions

#### CV Analysis Pipeline

```python
# ai-service/app/services/cv_analyzer.py

class CVAnalyzer:
    """
    CV Analysis Pipeline

    1. Document Parsing: Extract raw text from PDF/DOCX/TXT
    2. Section Identification: Detect CV sections (experience, education, etc.)
    3. Entity Extraction: Extract names, dates, companies, roles
    4. Skills Extraction: Identify technical and soft skills
    5. Summary Generation: Create professional summary
    6. Quality Assessment: Evaluate CV completeness and quality
    """

    async def analyze(self, document_content: str) -> CVAnalysisResult:
        # Step 1: Pre-process document
        cleaned_text = self.preprocess(document_content)

        # Step 2: GPT-4 Analysis
        prompt = self.build_analysis_prompt(cleaned_text)
        response = await self.openai_service.complete(
            model="gpt-4-turbo",
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": prompt}
            ],
            temperature=0.3,  # Low temperature for factual extraction
            response_format={"type": "json_object"}
        )

        # Step 3: Parse and validate response
        analysis = self.parse_response(response)

        # Step 4: Enrich with skills taxonomy
        analysis.skills = await self.skills_extractor.map_to_taxonomy(
            analysis.raw_skills
        )

        return analysis
```

#### Job Matching Algorithm

```python
# ai-service/app/services/job_matcher.py

class JobMatcher:
    """
    Multi-factor Job Matching Algorithm

    Scoring Components:
    1. Skills Match (40%): Overlap of required vs candidate skills
    2. Experience Match (25%): Years of experience alignment
    3. Location Match (15%): Geographic/remote preference alignment
    4. Semantic Match (20%): AI-powered relevance scoring
    """

    WEIGHTS = {
        "skills": 0.40,
        "experience": 0.25,
        "location": 0.15,
        "semantic": 0.20
    }

    async def calculate_match(
        self,
        cv_analysis: CVAnalysis,
        job: JobPosting
    ) -> MatchResult:

        # Calculate individual scores
        skills_score = self.calculate_skills_score(
            cv_analysis.skills,
            job.requirements
        )

        experience_score = self.calculate_experience_score(
            cv_analysis.experience_years,
            job.experience_level
        )

        location_score = self.calculate_location_score(
            cv_analysis.location,
            job.location,
            job.remote_policy
        )

        semantic_score = await self.calculate_semantic_score(
            cv_analysis.summary,
            job.description
        )

        # Calculate weighted overall score
        overall_score = (
            skills_score * self.WEIGHTS["skills"] +
            experience_score * self.WEIGHTS["experience"] +
            location_score * self.WEIGHTS["location"] +
            semantic_score * self.WEIGHTS["semantic"]
        )

        return MatchResult(
            overall_score=overall_score,
            skills_score=skills_score,
            experience_score=experience_score,
            location_score=location_score,
            semantic_score=semantic_score,
            breakdown=self.generate_breakdown(...)
        )
```

#### Job Description Generator

```python
# ai-service/app/services/job_generator.py

class JobDescriptionGenerator:
    """
    AI-Powered Job Description Generator

    Input: Job title, key requirements, company info
    Output: Professional, engaging job description
    """

    async def generate(self, input_data: JobGeneratorInput) -> str:
        prompt = f"""
        Generate a professional job description for the following position:

        Job Title: {input_data.title}
        Department: {input_data.department}
        Experience Level: {input_data.experience_level}

        Key Responsibilities:
        {self.format_list(input_data.responsibilities)}

        Required Skills:
        {self.format_list(input_data.required_skills)}

        Company Culture Keywords: {', '.join(input_data.culture_keywords)}

        Generate a compelling job description that includes:
        1. An engaging opening paragraph
        2. Detailed responsibilities section
        3. Required qualifications
        4. Preferred qualifications
        5. Benefits/perks section (placeholder)
        6. Equal opportunity statement

        Use a professional yet approachable tone.
        """

        response = await self.openai_service.complete(
            model="gpt-4-turbo",
            messages=[
                {"role": "system", "content": JOB_GENERATOR_SYSTEM_PROMPT},
                {"role": "user", "content": prompt}
            ],
            temperature=0.7,  # Higher for creative writing
            max_tokens=2000
        )

        return self.post_process(response.content)
```

### 8.3 AI Cost Management

```typescript
// lib/ai-cost-tracker.ts

interface AIUsageConfig {
  dailyBudget: number;      // USD
  perUserLimit: number;     // Requests per day
  modelPricing: {
    [model: string]: {
      input: number;        // $ per 1K tokens
      output: number;       // $ per 1K tokens
    };
  };
}

const AI_CONFIG: AIUsageConfig = {
  dailyBudget: 100,         // $100/day limit
  perUserLimit: 50,         // 50 AI requests per user per day
  modelPricing: {
    "gpt-4-turbo": {
      input: 0.01,          // $0.01 per 1K input tokens
      output: 0.03          // $0.03 per 1K output tokens
    },
    "gpt-4o": {
      input: 0.005,
      output: 0.015
    }
  }
};
```

---

## 9. Security Architecture

### 9.1 Authentication Flow

```
+------------------+     +------------------+     +------------------+
|   Client         |     |   Next.js API    |     |   Database       |
+------------------+     +------------------+     +------------------+
        |                        |                        |
        | 1. Login Request       |                        |
        |  (email, password)     |                        |
        |----------------------->|                        |
        |                        |                        |
        |                        | 2. Verify Credentials  |
        |                        |----------------------->|
        |                        |                        |
        |                        | 3. User Record         |
        |                        |<-----------------------|
        |                        |                        |
        |                        | 4. Verify Password     |
        |                        |   (bcrypt compare)     |
        |                        |                        |
        |                        | 5. Generate JWT        |
        |                        |   (access + refresh)   |
        |                        |                        |
        |                        | 6. Create Session      |
        |                        |----------------------->|
        |                        |                        |
        | 7. Return Tokens       |                        |
        |   (HTTP-only cookies)  |                        |
        |<-----------------------|                        |
        |                        |                        |
```

### 9.2 Security Measures

| Layer | Measure | Implementation |
|-------|---------|----------------|
| **Authentication** | JWT with refresh tokens | HTTP-only cookies, short expiry |
| **Password Storage** | bcrypt hashing | Cost factor: 12 |
| **API Security** | Rate limiting | 100 req/min per IP |
| **Input Validation** | Zod schemas | All API endpoints |
| **File Upload** | Type & size validation | Whitelist extensions, 10MB max |
| **XSS Prevention** | Content Security Policy | Strict CSP headers |
| **CSRF Protection** | SameSite cookies | Strict mode |
| **SQL Injection** | Prisma ORM | Parameterized queries |
| **Data Encryption** | TLS 1.3 | All traffic encrypted |
| **Secrets Management** | Environment variables | .env files, never in code |

### 9.3 Authorization Matrix

| Resource | CANDIDATE | EMPLOYER | ADMIN |
|----------|-----------|----------|-------|
| View own CV | Yes | - | Yes |
| Upload CV | Yes | - | Yes |
| Delete own CV | Yes | - | Yes |
| View job listings | Yes | Yes | Yes |
| Apply to jobs | Yes | - | Yes |
| Create job posting | - | Yes | Yes |
| View applicants | - | Own jobs | Yes |
| View all users | - | - | Yes |
| System settings | - | - | Yes |

---

## 10. Deployment Architecture

### 10.1 Production Deployment

```
+------------------------------------------------------------------+
|                         CDN (CloudFlare)                          |
|                    Static assets, edge caching                    |
+----------------------------------+-------------------------------+
                                   |
                                   v
+------------------------------------------------------------------+
|                      Load Balancer (AWS ALB)                      |
|                    SSL termination, health checks                 |
+----------------------------------+-------------------------------+
                                   |
                    +--------------|---------------+
                    |              |               |
                    v              v               v
           +-------------+ +-------------+ +-------------+
           | Next.js     | | Next.js     | | Next.js     |
           | Instance 1  | | Instance 2  | | Instance 3  |
           | (Vercel/ECS)| | (Vercel/ECS)| | (Vercel/ECS)|
           +------+------+ +------+------+ +------+------+
                  |              |               |
                  +--------------|---------------+
                                 |
                    +------------+-------------+
                    |                          |
                    v                          v
           +----------------+        +------------------+
           | Python AI      |        | PostgreSQL       |
           | Service (ECS)  |        | (AWS RDS)        |
           +-------+--------+        | Primary + Replica|
                   |                 +------------------+
                   v
           +----------------+        +------------------+
           | Redis Cache    |        | AWS S3           |
           | (ElastiCache)  |        | (File Storage)   |
           +----------------+        +------------------+
```

### 10.2 Environment Configuration

```bash
# .env.example

# Application
NODE_ENV=production
NEXT_PUBLIC_APP_URL=https://cvreview.app
NEXTAUTH_URL=https://cvreview.app
NEXTAUTH_SECRET=your-nextauth-secret

# Database
DATABASE_URL=postgresql://user:pass@host:5432/cvreview

# Redis
REDIS_URL=redis://host:6379

# AI Service
AI_SERVICE_URL=http://ai-service:8000
AI_SERVICE_API_KEY=your-internal-api-key

# OpenAI
OPENAI_API_KEY=sk-your-openai-key
OPENAI_ORG_ID=org-your-org-id

# AWS
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_S3_BUCKET=cvreview-uploads

# Email
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASS=your-sendgrid-key
EMAIL_FROM=noreply@cvreview.app
```

---

## 11. Scalability Considerations

### 11.1 Horizontal Scaling Strategy

| Component | Scaling Trigger | Strategy |
|-----------|-----------------|----------|
| Next.js App | CPU > 70%, RPS > 1000 | Auto-scale 2-10 instances |
| Python AI Service | Queue depth > 100 | Auto-scale 1-5 instances |
| PostgreSQL | Read queries > 5000/s | Add read replicas |
| Redis | Memory > 70% | Cluster mode |

### 11.2 Performance Optimization

- **Database**: Indexed queries, connection pooling (PgBouncer)
- **Caching**: Redis for sessions, API responses, match results
- **CDN**: Static assets, edge caching for public pages
- **Queue**: Background processing for CV analysis
- **Compression**: Gzip/Brotli for API responses

### 11.3 Estimated Resource Requirements

| Phase | Users | Next.js | AI Service | Database | Monthly Cost |
|-------|-------|---------|------------|----------|--------------|
| MVP | 1,000 | 1 instance | 1 instance | db.t3.small | ~$150 |
| Growth | 10,000 | 3 instances | 2 instances | db.t3.medium | ~$500 |
| Scale | 100,000 | 5 instances | 5 instances | db.r6g.large | ~$2,000 |

---

## 12. Technology Stack Details

### 12.1 Frontend Dependencies

```json
{
  "dependencies": {
    "next": "14.x",
    "react": "18.x",
    "react-dom": "18.x",
    "typescript": "5.x",
    "tailwindcss": "3.x",
    "@tanstack/react-query": "5.x",
    "zustand": "4.x",
    "react-hook-form": "7.x",
    "zod": "3.x",
    "@radix-ui/react-*": "latest",
    "lucide-react": "latest",
    "next-auth": "4.x",
    "axios": "1.x",
    "date-fns": "2.x"
  }
}
```

### 12.2 Backend Dependencies

```json
{
  "dependencies": {
    "@prisma/client": "5.x",
    "bcryptjs": "2.x",
    "jsonwebtoken": "9.x",
    "zod": "3.x",
    "multer": "1.x",
    "@aws-sdk/client-s3": "3.x",
    "nodemailer": "6.x",
    "bullmq": "4.x",
    "ioredis": "5.x"
  }
}
```

### 12.3 Python AI Service Dependencies

```txt
# requirements.txt
fastapi==0.109.x
uvicorn==0.27.x
openai==1.x
python-multipart==0.0.x
pydantic==2.x
redis==5.x
python-docx==1.x
PyPDF2==3.x
tiktoken==0.5.x
numpy==1.26.x
scikit-learn==1.4.x
```

---

## Appendix A: Glossary

| Term | Definition |
|------|------------|
| **CV** | Curriculum Vitae - document containing candidate's professional history |
| **Skills Taxonomy** | Hierarchical classification system for skills |
| **Match Score** | 0-100 rating indicating job-candidate compatibility |
| **Semantic Matching** | AI-powered text similarity analysis |
| **JWT** | JSON Web Token - secure authentication token format |

---

## Appendix B: Change Log

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0.0 | 2026-01-20 | System Architect Agent | Initial architecture document |

---

*This document is maintained by the System Architecture team and should be updated whenever significant architectural changes are made.*
