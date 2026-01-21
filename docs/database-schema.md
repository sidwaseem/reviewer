# Database Schema Documentation

## Overview

This document describes the database architecture for the AI-powered CV Review application. The schema is designed using Prisma ORM with PostgreSQL as the database engine.

## Entity Relationship Diagram

```
┌─────────────┐       ┌─────────────┐       ┌─────────────┐
│    User     │──────▶│   Company   │◀──────│    Job      │
└─────────────┘       └─────────────┘       └─────────────┘
       │                                           │
       │                                           │
       ▼                                           ▼
┌─────────────┐                           ┌─────────────┐
│     CV      │                           │  JobSkill   │
└─────────────┘                           └─────────────┘
       │                                         │
       │                                         │
       ├──────────────────────────────────────────┤
       │                    │                     │
       ▼                    ▼                     ▼
┌─────────────┐     ┌─────────────┐       ┌─────────────┐
│   CVSkill   │     │  JobMatch   │       │    Skill    │
└─────────────┘     └─────────────┘       └─────────────┘
       │
       │
       ▼
┌─────────────┐
│  Analysis   │
└─────────────┘
```

## Core Entities

### 1. User

Primary entity for all platform users (job seekers and employers).

| Field | Type | Description |
|-------|------|-------------|
| id | String (CUID) | Primary key |
| email | String | Unique email address |
| emailVerified | DateTime? | Email verification timestamp |
| passwordHash | String? | Bcrypt password hash (null for OAuth) |
| authProvider | AuthProvider | LOGIN method (EMAIL, GOOGLE, LINKEDIN, GITHUB) |
| firstName | String | User's first name |
| lastName | String | User's last name |
| phone | String? | Contact phone number |
| avatarUrl | String? | Profile picture URL |
| role | UserRole | JOB_SEEKER, EMPLOYER, or ADMIN |
| headline | String? | Professional headline (job seekers) |
| bio | String? | Extended biography |
| location | String? | Current location |
| companyId | String? | Associated company (employers) |
| isActive | Boolean | Account status |
| deletedAt | DateTime? | Soft delete timestamp |

**Indexes:**
- `email` - Login lookup
- `role` - Role-based queries
- `companyId` - Company association
- `isActive, role` - Active user queries

### 2. CV (Resume)

Uploaded resume documents with parsed content and metadata.

| Field | Type | Description |
|-------|------|-------------|
| id | String (CUID) | Primary key |
| userId | String | Owner reference |
| fileName | String | Original file name |
| fileUrl | String | Cloud storage URL |
| fileSize | Int | Size in bytes |
| mimeType | String | Document type |
| status | CVStatus | Processing status |
| title | String? | CV title/headline |
| summary | String? | Professional summary |
| parsedData | Json? | Complete structured data |
| rawText | String? | Full text for search |
| isPrimary | Boolean | Default CV flag |
| isPublic | Boolean | Visibility to employers |
| deletedAt | DateTime? | Soft delete timestamp |

**Status Flow:**
```
UPLOADED → PROCESSING → PARSED → ANALYZED
                ↓
              FAILED
```

**Indexes:**
- `userId` - User's CVs lookup
- `status` - Processing queue
- `isPrimary` - Default CV queries
- `isPublic` - Public CV searches

### 3. Skill

Master skill taxonomy for matching and categorization.

| Field | Type | Description |
|-------|------|-------------|
| id | String (CUID) | Primary key |
| name | String | Skill name (unique) |
| slug | String | URL-friendly identifier |
| category | String? | Main category |
| subcategory | String? | Sub-category |
| description | String? | Skill description |
| isVerified | Boolean | Admin-verified flag |
| parentSkillId | String? | Parent skill for hierarchy |

**Categories:**
- Programming Languages
- Frontend Development
- Backend Development
- Databases
- DevOps & Cloud
- AI & Machine Learning
- Testing & Quality
- Soft Skills

### 4. Job

Job postings from employers.

| Field | Type | Description |
|-------|------|-------------|
| id | String (CUID) | Primary key |
| employerId | String | Posting employer |
| companyId | String? | Associated company |
| title | String | Job title |
| slug | String | URL-friendly identifier |
| description | String | Full job description |
| employmentType | EmploymentType | FULL_TIME, PART_TIME, etc. |
| experienceLevel | String? | Entry, Mid, Senior, etc. |
| location | String? | Job location |
| isRemote | Boolean | Remote work available |
| salaryMin | Int? | Minimum salary |
| salaryMax | Int? | Maximum salary |
| salaryCurrency | String | Currency code |
| status | JobStatus | DRAFT, ACTIVE, CLOSED, etc. |
| publishedAt | DateTime? | Publication date |
| expiresAt | DateTime? | Expiration date |
| viewCount | Int | View statistics |

**Status Flow:**
```
DRAFT → ACTIVE → PAUSED → CLOSED
                    ↓        ↓
                  FILLED  FILLED
```

### 5. JobMatch

AI-generated matches between CVs and jobs.

| Field | Type | Description |
|-------|------|-------------|
| id | String (CUID) | Primary key |
| cvId | String | Matched CV |
| jobId | String | Matched job |
| overallScore | Float | Match score (0-100) |
| skillScore | Float? | Skill match component |
| experienceScore | Float? | Experience match component |
| educationScore | Float? | Education match component |
| matchDetails | Json? | Detailed breakdown |
| strengths | String[] | Key match strengths |
| gaps | String[] | Potential concerns |
| status | MatchStatus | Pipeline status |
| employerViewed | Boolean | Employer view flag |
| candidateViewed | Boolean | Candidate view flag |
| statusHistory | Json[] | Status change log |

**Match Status Flow:**
```
SUGGESTED → VIEWED → SHORTLISTED → CONTACTED → INTERVIEWED → OFFERED → HIRED
                                                   ↓            ↓
                                              REJECTED     WITHDRAWN
```

### 6. Analysis

AI-generated analysis results for CVs.

| Field | Type | Description |
|-------|------|-------------|
| id | String (CUID) | Primary key |
| cvId | String | Analyzed CV |
| type | AnalysisType | Type of analysis |
| score | Float? | Analysis score |
| grade | String? | Letter grade |
| summary | String? | Brief summary |
| findings | Json | Detailed findings |
| recommendations | String[] | Improvement suggestions |
| modelVersion | String? | AI model version |
| confidence | Float? | Analysis confidence |
| isLatest | Boolean | Most recent flag |

**Analysis Types:**
- OVERALL_SCORE - Comprehensive quality score
- SKILL_ASSESSMENT - Individual skill evaluation
- EXPERIENCE_REVIEW - Work history analysis
- FORMAT_CHECK - Document structure review
- ATS_COMPATIBILITY - ATS optimization score
- IMPROVEMENT_TIPS - Actionable suggestions
- KEYWORD_ANALYSIS - Industry keyword presence
- CAREER_TRAJECTORY - Career progression analysis

## Junction Tables

### CVSkill

Links CVs to skills with proficiency metadata.

| Field | Type | Description |
|-------|------|-------------|
| cvId | String | CV reference |
| skillId | String | Skill reference |
| level | SkillLevel | Proficiency level |
| yearsOfExperience | Float? | Years with skill |
| confidence | Float? | AI extraction confidence |
| mentions | Int | Times mentioned in CV |
| isVerified | Boolean | User-verified flag |

### JobSkill

Links jobs to required skills.

| Field | Type | Description |
|-------|------|-------------|
| jobId | String | Job reference |
| skillId | String | Skill reference |
| isRequired | Boolean | Required vs nice-to-have |
| minimumLevel | SkillLevel | Minimum proficiency |
| yearsRequired | Int? | Required experience |
| priority | Int | Matching priority weight |

## Supporting Tables

### Experience

Work history entries from CVs.

### Education

Educational background from CVs.

### Certification

Professional certifications from CVs.

### Company

Employer organization profiles.

### Session

User authentication sessions.

### Notification

User notifications for events.

### AuditLog

System audit trail for compliance.

### SystemConfig

Application configuration values.

## Enums

### UserRole
- JOB_SEEKER
- EMPLOYER
- ADMIN

### AuthProvider
- EMAIL
- GOOGLE
- LINKEDIN
- GITHUB

### CVStatus
- UPLOADED
- PROCESSING
- PARSED
- ANALYZED
- FAILED

### EmploymentType
- FULL_TIME
- PART_TIME
- CONTRACT
- FREELANCE
- INTERNSHIP
- TEMPORARY

### JobStatus
- DRAFT
- ACTIVE
- PAUSED
- CLOSED
- FILLED

### MatchStatus
- SUGGESTED
- VIEWED
- SHORTLISTED
- CONTACTED
- INTERVIEWED
- OFFERED
- HIRED
- REJECTED
- WITHDRAWN

### SkillLevel
- BEGINNER
- INTERMEDIATE
- ADVANCED
- EXPERT

### AnalysisType
- OVERALL_SCORE
- SKILL_ASSESSMENT
- EXPERIENCE_REVIEW
- FORMAT_CHECK
- ATS_COMPATIBILITY
- IMPROVEMENT_TIPS
- KEYWORD_ANALYSIS
- CAREER_TRAJECTORY

## Database Commands

### Setup
```bash
# Generate Prisma client
npx prisma generate

# Create migration
npx prisma migrate dev --name init

# Apply migration to production
npx prisma migrate deploy

# Seed database
npx prisma db seed
```

### Development
```bash
# Open Prisma Studio
npx prisma studio

# Reset database (drops and recreates)
npx prisma migrate reset

# Push schema changes without migration
npx prisma db push
```

### Introspection
```bash
# Generate schema from existing database
npx prisma db pull
```

## Performance Considerations

### Indexing Strategy

1. **Primary Keys**: All tables use CUID for distributed systems compatibility
2. **Foreign Keys**: Indexed for join performance
3. **Query Patterns**: Composite indexes for common query combinations
4. **Full-Text Search**: Enabled via Prisma preview features

### Soft Deletes

Tables with `deletedAt` fields support soft deletion:
- User
- CV
- Company
- Job

Queries should filter `WHERE deletedAt IS NULL` for active records.

### Partitioning Candidates

For high-volume tables, consider partitioning:
- `audit_logs` - By time range
- `notifications` - By time range
- `job_matches` - By status or date

## Security Notes

1. **Password Storage**: Uses bcrypt hashing
2. **Session Management**: Token-based with expiration
3. **Audit Trail**: All sensitive operations logged
4. **Soft Deletes**: Data preserved for compliance
5. **Encryption**: Sensitive fields should be encrypted at application layer
