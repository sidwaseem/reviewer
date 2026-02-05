# Feature Prioritization Matrix - AI-Powered CV Review Application

## Executive Summary

This document outlines the strategic prioritization of features for the AI-powered CV Review application. The analysis uses MoSCoW prioritization, value-effort mapping, risk assessment, and dependency analysis to define a clear MVP and phased development roadmap.

---

## 1. MoSCoW Prioritization

### Must Have (MVP Critical)

| Feature | Category | Justification |
|---------|----------|---------------|
| Account creation/authentication | Job Seeker | Core platform access requirement |
| CV upload (single) | Job Seeker | Primary user action, enables all analysis |
| CV parsing and data extraction | Job Seeker | Foundation for AI features |
| AI-powered CV analysis | Job Seeker | Core value proposition |
| Skills extraction and visualization | Job Seeker | Key differentiator, high user value |
| ATS score calculation | Job Seeker | Primary metric users seek |
| Improvement suggestions | Job Seeker | Actionable value delivery |
| Company account setup | Employer | Enables employer-side marketplace |
| Job posting creation | Employer | Core employer action |
| Basic admin panel | Platform | Operational necessity |

### Should Have (Important, Not MVP Critical)

| Feature | Category | Justification |
|---------|----------|---------------|
| CV upload (multiple) | Job Seeker | Convenience, version management |
| Job search and filtering | Job Seeker | Marketplace functionality |
| AI job matching | Job Seeker | High value, requires job data |
| Profile management | Job Seeker | User retention feature |
| Notifications (email) | Job Seeker | Engagement driver |
| Candidate search | Employer | Core employer value |
| Application management | Employer | Workflow completion |
| AI job description generator | Employer | Efficiency feature |
| Analytics and reporting | Platform | Business intelligence |

### Could Have (Nice to Have)

| Feature | Category | Justification |
|---------|----------|---------------|
| Job applications tracking | Job Seeker | Convenience feature |
| In-app messaging | Platform | Enhanced communication |
| Hiring pipeline/ATS | Employer | Advanced workflow |
| Analytics dashboard | Employer | Value-add for premium |
| Team collaboration | Employer | Enterprise feature |
| Bulk actions | Employer | Efficiency at scale |
| Content management | Platform | Marketing capability |

### Won't Have (Future/V2+)

| Feature | Category | Justification |
|---------|----------|---------------|
| Payment/subscription | Platform | Validate value first |
| Advanced ATS integration | Employer | Complex integration |
| Video resume analysis | Job Seeker | Future AI capability |
| Interview scheduling | Platform | Adjacent feature |
| Mobile native apps | Platform | Web-first strategy |

---

## 2. Value vs Effort Matrix

```
                            HIGH VALUE
                                |
                    Quick Wins  |  Strategic Investments
                                |
          +--------------------+--------------------+
          |                    |                    |
          | - CV Parsing       | - AI Job Matching  |
          | - ATS Score        | - Hiring Pipeline  |
          | - Skills Extract   | - AI JD Generator  |
          | - Basic Analysis   | - Advanced Search  |
          | - Auth System      | - Analytics Dash   |
          |                    |                    |
LOW  -----+--------------------+--------------------+----- HIGH
EFFORT    |                    |                    |      EFFORT
          |                    |                    |
          | - Profile Mgmt     | - Team Collab      |
          | - Job Posting      | - Bulk Actions     |
          | - Notifications    | - In-app Messaging |
          | - Basic Filtering  | - Payment System   |
          |                    |                    |
          +--------------------+--------------------+
                                |
                   Fill-ins     |    Avoid/Defer
                                |
                            LOW VALUE
```

### Quadrant Analysis

**Quick Wins (High Value, Low Effort)** - Prioritize First
- CV parsing and data extraction
- ATS score calculation
- Skills extraction and visualization
- Basic CV analysis
- Authentication system

**Strategic Investments (High Value, High Effort)** - Plan Carefully
- AI job matching algorithm
- Full hiring pipeline/ATS
- AI job description generator
- Advanced candidate search
- Employer analytics dashboard

**Fill-ins (Low Value, Low Effort)** - Include When Convenient
- Profile management
- Basic job posting
- Email notifications
- Simple job filtering

**Avoid/Defer (Low Value, High Effort)** - Future Phases
- Team collaboration features
- Bulk actions
- In-app messaging system
- Payment/subscription system

---

## 3. MVP Feature Set Definition

### Phase 1: MVP (Weeks 1-6)

**Core Job Seeker Experience**
```
User Journey: Register → Upload CV → View Analysis → Get Suggestions
```

| Feature | Priority | Sprint |
|---------|----------|--------|
| User authentication (email/OAuth) | P0 | 1 |
| Single CV upload | P0 | 1 |
| CV parsing engine | P0 | 1-2 |
| AI analysis integration | P0 | 2-3 |
| Skills extraction | P0 | 3 |
| ATS score display | P0 | 3-4 |
| Improvement suggestions | P0 | 4 |
| Basic dashboard | P0 | 4-5 |
| Basic job listing view | P1 | 5-6 |

**Core Employer Experience**
```
User Journey: Register Company → Post Job → View Applicants
```

| Feature | Priority | Sprint |
|---------|----------|--------|
| Company registration | P0 | 2 |
| Basic job posting | P0 | 3-4 |
| Application viewing | P1 | 5-6 |

**Platform Essentials**
| Feature | Priority | Sprint |
|---------|----------|--------|
| Admin authentication | P0 | 1 |
| User management | P0 | 2 |
| Basic monitoring | P0 | 3-4 |

### Phase 2: Growth (Weeks 7-12)

**Enhanced Job Seeker Features**
| Feature | Priority | Target |
|---------|----------|--------|
| Multiple CV uploads | P1 | Week 7-8 |
| Job search with filters | P1 | Week 8-9 |
| AI job matching | P1 | Week 9-10 |
| Profile management | P1 | Week 10-11 |
| Email notifications | P1 | Week 11-12 |

**Enhanced Employer Features**
| Feature | Priority | Target |
|---------|----------|--------|
| Candidate search | P1 | Week 7-8 |
| Application management | P1 | Week 8-9 |
| AI job description generator | P1 | Week 9-10 |

**Platform Enhancements**
| Feature | Priority | Target |
|---------|----------|--------|
| Analytics dashboard | P1 | Week 10-11 |
| Content management | P1 | Week 11-12 |

### Phase 3: Scale (Weeks 13-20)

**Advanced Job Seeker Features**
| Feature | Priority | Target |
|---------|----------|--------|
| Job application tracking | P2 | Week 13-14 |
| Career recommendations | P2 | Week 15-16 |

**Advanced Employer Features**
| Feature | Priority | Target |
|---------|----------|--------|
| Hiring pipeline/ATS | P2 | Week 13-15 |
| Team collaboration | P2 | Week 16-17 |
| Employer analytics | P2 | Week 18-19 |
| Bulk actions | P2 | Week 19-20 |

**Platform Expansion**
| Feature | Priority | Target |
|---------|----------|--------|
| In-app messaging | P2 | Week 14-15 |
| Payment/subscription | P2 | Week 17-20 |
| Advanced reporting | P2 | Week 18-20 |

---

## 4. Risk Assessment

### Phase 1 (MVP) Risks

| Risk | Category | Probability | Impact | Mitigation |
|------|----------|-------------|--------|------------|
| CV parsing accuracy issues | Technical | Medium | High | Use established libraries (pdf-parse, mammoth), extensive testing |
| AI analysis unreliable | AI | Medium | Critical | Start with rule-based + AI hybrid, human validation loop |
| Authentication security gaps | Security | Low | Critical | Use proven auth providers (Auth.js, Clerk) |
| Slow processing times | Performance | Medium | Medium | Async processing, job queues, progress indicators |
| Poor user adoption | Market | Medium | High | Focus on core value, iterate quickly on feedback |

### Phase 2 (Growth) Risks

| Risk | Category | Probability | Impact | Mitigation |
|------|----------|-------------|--------|------------|
| AI matching inaccuracy | AI | Medium | High | Continuous model training, feedback loops |
| Search scalability | Technical | Medium | Medium | Elasticsearch/Algolia from start |
| Email deliverability | Technical | Low | Medium | Use established providers (SendGrid, Resend) |
| Employer churn | Market | Medium | High | Focus on ROI metrics, quick time-to-value |

### Phase 3 (Scale) Risks

| Risk | Category | Probability | Impact | Mitigation |
|------|----------|-------------|--------|------------|
| ATS integration complexity | Technical | High | Medium | Build modular, API-first architecture |
| Payment compliance | Regulatory | Medium | High | Use Stripe, ensure PCI compliance |
| Team feature complexity | Technical | Medium | Medium | Clear permission model from start |
| Competition | Market | Medium | High | Focus on unique AI capabilities |

### Risk Heat Map

```
           LOW IMPACT          HIGH IMPACT
          +----------+----------+
   HIGH   |          | ATS      |
PROB.     |          | Integr.  |
          +----------+----------+
   MED    | Slow     | AI Accur.|
PROB.     | Process  | Adoption |
          +----------+----------+
   LOW    | Email    | Auth     |
PROB.     | Delivery | Security |
          +----------+----------+
```

---

## 5. Dependency Mapping

### Feature Dependencies Diagram

```
                    +------------------+
                    |   AUTHENTICATION |
                    +--------+---------+
                             |
              +--------------+--------------+
              |                             |
    +---------v---------+         +---------v---------+
    |   JOB SEEKER      |         |   EMPLOYER        |
    |   DASHBOARD       |         |   DASHBOARD       |
    +--------+----------+         +---------+---------+
             |                              |
    +--------v----------+         +---------v---------+
    |   CV UPLOAD       |         |   JOB POSTING     |
    +--------+----------+         +---------+---------+
             |                              |
    +--------v----------+                   |
    |   CV PARSING      |                   |
    +--------+----------+                   |
             |                              |
    +--------v----------+                   |
    |   AI ANALYSIS     |<------------------+
    +--------+----------+                   |
             |                              |
    +--------+--------+---------+           |
    |        |        |         |           |
+---v---+ +--v--+ +---v---+ +---v---+       |
| SKILLS| | ATS | |IMPROVE| | MATCH |<------+
| EXTR. | |SCORE| |SUGGEST| | ALGO  |
+-------+ +-----+ +-------+ +-------+
                              |
                    +---------v---------+
                    |   JOB SEARCH      |
                    +---------+---------+
                              |
                    +---------v---------+
                    |   APPLICATION     |
                    |   MANAGEMENT      |
                    +---------+---------+
                              |
                    +---------v---------+
                    |   HIRING          |
                    |   PIPELINE        |
                    +-------------------+
```

### Technical Prerequisites

```
+-------------------+     +-------------------+     +-------------------+
|   INFRASTRUCTURE  |     |   DATA LAYER      |     |   AI/ML LAYER     |
+-------------------+     +-------------------+     +-------------------+
| - Next.js Setup   |---->| - Database Schema |---->| - OpenAI API      |
| - Auth Provider   |     | - File Storage    |     | - Embeddings DB   |
| - Hosting (Vercel)|     | - Cache Layer     |     | - Vector Search   |
| - CDN             |     | - Job Queue       |     | - Model Fine-tune |
+-------------------+     +-------------------+     +-------------------+
         |                        |                        |
         v                        v                        v
+-------------------+     +-------------------+     +-------------------+
|   Phase 1 (MVP)   |     |   Phase 2         |     |   Phase 3         |
+-------------------+     +-------------------+     +-------------------+
```

### Integration Requirements

| Feature | Dependencies | External Services |
|---------|--------------|-------------------|
| Authentication | Database | Auth.js / Clerk / Supabase Auth |
| CV Upload | Storage | AWS S3 / Cloudflare R2 / Supabase Storage |
| CV Parsing | File Processing | pdf-parse, mammoth.js |
| AI Analysis | AI Provider | OpenAI API / Anthropic API |
| Skills Extraction | AI + Database | Vector DB (Pinecone/Supabase pgvector) |
| Job Matching | AI + Search | Embeddings + Vector similarity |
| Email Notifications | Queue | SendGrid / Resend / Postmark |
| Payment | Database | Stripe |

---

## 6. Release Milestones

### MVP Release Criteria (Week 6)

**Functional Requirements:**
- [ ] User can register and login
- [ ] User can upload a CV (PDF/DOCX)
- [ ] System parses CV and extracts data
- [ ] AI provides analysis and ATS score
- [ ] User receives improvement suggestions
- [ ] Employer can register company
- [ ] Employer can post basic job listing

**Non-Functional Requirements:**
- [ ] Page load < 3 seconds
- [ ] CV processing < 30 seconds
- [ ] 99% uptime
- [ ] Mobile responsive
- [ ] WCAG 2.1 AA accessible

**Quality Gates:**
- [ ] 80% test coverage
- [ ] Zero critical bugs
- [ ] Security audit passed
- [ ] GDPR compliant

### Phase 2 Release Criteria (Week 12)

**Functional Requirements:**
- [ ] Multiple CV support
- [ ] Job search and filtering
- [ ] AI job matching working
- [ ] Candidate search for employers
- [ ] Application management
- [ ] Email notifications

**Quality Gates:**
- [ ] AI matching accuracy > 70%
- [ ] Search results < 500ms
- [ ] User satisfaction > 4.0/5.0

### Phase 3 Release Criteria (Week 20)

**Functional Requirements:**
- [ ] Full hiring pipeline
- [ ] Team collaboration
- [ ] Payment integration
- [ ] Advanced analytics

**Quality Gates:**
- [ ] Enterprise-ready security
- [ ] SOC 2 compliance progress
- [ ] 99.9% uptime

---

## 7. Success Metrics by Phase

### MVP Metrics (Phase 1)
| Metric | Target | Measurement |
|--------|--------|-------------|
| User Registration | 500 | Signups |
| CV Uploads | 300 | Total uploads |
| Analysis Completion | 90% | Upload to analysis |
| NPS Score | > 30 | User survey |

### Growth Metrics (Phase 2)
| Metric | Target | Measurement |
|--------|--------|-------------|
| Monthly Active Users | 2,000 | MAU |
| Job Applications | 500 | Via platform |
| Employer Accounts | 50 | Active posting |
| AI Match Accuracy | > 70% | User feedback |

### Scale Metrics (Phase 3)
| Metric | Target | Measurement |
|--------|--------|-------------|
| Monthly Active Users | 10,000 | MAU |
| Paid Subscriptions | 200 | Revenue accounts |
| Enterprise Clients | 10 | Contracts |
| Platform GMV | $100K | Monthly |

---

## 8. Resource Allocation

### Team Structure by Phase

**Phase 1 (MVP):**
- 1 Full-stack Developer (Lead)
- 1 AI/ML Engineer (Part-time)
- 1 Designer (Part-time)

**Phase 2 (Growth):**
- 2 Full-stack Developers
- 1 AI/ML Engineer
- 1 Designer
- 1 QA Engineer (Part-time)

**Phase 3 (Scale):**
- 3 Full-stack Developers
- 1 AI/ML Engineer
- 1 DevOps Engineer
- 1 Designer
- 1 QA Engineer
- 1 Product Manager

---

## Appendix A: Feature Detail Cards

### CV Upload & Parsing

**User Story:** As a job seeker, I want to upload my CV so I can receive AI-powered analysis.

**Acceptance Criteria:**
- Supports PDF and DOCX formats
- Max file size: 10MB
- Processing time < 30 seconds
- Extracts: contact info, work history, education, skills
- Error handling for corrupted/unsupported files

**Technical Notes:**
- Use pdf-parse for PDF extraction
- Use mammoth.js for DOCX conversion
- Store raw + parsed data
- Implement retry logic

### ATS Score Calculation

**User Story:** As a job seeker, I want to see my ATS compatibility score so I know how my CV performs in automated screening.

**Acceptance Criteria:**
- Score 0-100
- Breakdown by category (format, keywords, structure)
- Comparison to job-specific requirements
- Historical score tracking

**Technical Notes:**
- Combine rule-based checks + AI analysis
- Weight factors: keywords (40%), format (30%), structure (30%)
- Cache scores for repeated analysis

### AI Job Matching

**User Story:** As a job seeker, I want AI to suggest jobs that match my skills and experience.

**Acceptance Criteria:**
- Match score for each job
- Explanation of match/gap
- Ranked recommendations
- Filter by location, salary, type

**Technical Notes:**
- Use embedding similarity (cosine)
- Combine skill match + experience level + preferences
- Real-time re-ranking on user feedback

---

## Appendix B: Competitive Analysis Summary

| Feature | Us (MVP) | LinkedIn | Indeed | Glassdoor |
|---------|----------|----------|--------|-----------|
| CV Analysis | AI-powered | Basic | None | None |
| ATS Score | Yes | No | No | No |
| Skills Extraction | AI + Visual | Manual | No | No |
| Job Matching | AI-based | Algorithm | Algorithm | Algorithm |
| Improvement Tips | Personalized | Generic | None | None |

**Our Differentiators:**
1. AI-first CV analysis with actionable insights
2. Real ATS score simulation
3. Visual skills mapping and gap analysis
4. Personalized improvement suggestions
5. Two-sided marketplace from day one

---

---

## 9. Recent Feature Additions (February 2026)

### AI Chat Agent CV-Grounded RAG ✅ COMPLETE

**Category:** Strategic Investment (High Value, High Effort) - NOW DELIVERED

**What was implemented:**
- Chat agents (Jarvis for job seekers, Friday for recruiters) initialized with user's CV from database
- RAG (Retrieval-Augmented Generation) pattern: CV data injected into every LLM prompt
- All agent responses strictly grounded in actual CV content - no hallucination
- Pre-fetching of CV at agent creation time for immediate availability

**Impact:**
- Eliminates generic AI responses - every answer is personalized to the user's real background
- Job recommendations matched against actual skills documented in CV
- Interview prep generates practice questions from real work history
- Salary advice calibrated to documented experience level
- Candidate screening (Friday) evaluates only based on real CV qualifications

**Files involved:**
- `ai-service/app/api/routes/chat.py` - CV pre-fetching, async agent creation
- `ai-service/app/agents/base_agent.py` - CV-grounding in system prompt
- `ai-service/app/agents/jarvis_agent.py` - Full CV injection in all handlers
- `ai-service/app/agents/friday_agent.py` - Company data loading, CV-grounded screening

---

*Document Version: 1.1*
*Last Updated: February 2026*
*Next Review: Post-MVP Launch*
