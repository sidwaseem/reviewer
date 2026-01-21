# Product Requirements Document (PRD)

# AI-Powered CV Review Web Application

## Document Information

| Attribute        | Value                              |
| ---------------- | ---------------------------------- |
| Document Version | 1.0.0                              |
| Created Date     | 2026-01-20                         |
| Last Updated     | 2026-01-21                         |
| Author           | Business Analyst / Product Manager |
| Status           | Draft                              |
| Review Status    | Pending Stakeholder Approval       |

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [User Personas](#2-user-personas)
3. [Feature Specifications](#3-feature-specifications)
   - 3.1 [CV Upload System](#31-cv-upload-system)
   - 3.2 [AI CV Analysis](#32-ai-cv-analysis)
   - 3.3 [Skills Extraction](#33-skills-extraction)
   - 3.4 [Job Matching](#34-job-matching)
   - 3.5 [Employer Features](#35-employer-features)
   - 3.6 [AI Job Description Generator](#36-ai-job-description-generator)
4. [User Stories](#4-user-stories)
5. [Non-Functional Requirements](#5-non-functional-requirements)
6. [Competitive Analysis](#6-competitive-analysis)
7. [Edge Cases & Error Handling](#7-edge-cases--error-handling)
8. [Assumptions & Constraints](#8-assumptions--constraints)
9. [Out of Scope](#9-out-of-scope)
10. [Success Metrics](#10-success-metrics)
11. [Glossary](#11-glossary)

---

## 1. Executive Summary

### 1.1 Product Vision

The AI-Powered CV Review Application is a comprehensive recruitment platform that leverages artificial intelligence to transform how job seekers optimize their resumes and how employers discover talent. The platform provides intelligent CV analysis, skills extraction, job matching, and AI-assisted job description generation to create a more efficient, equitable, and effective hiring ecosystem.

### 1.2 Problem Statement

**For Job Seekers:**

- CVs often fail to pass Applicant Tracking Systems (ATS) due to formatting or keyword issues
- Lack of actionable feedback on CV quality and content
- Difficulty identifying skill gaps for target roles
- Time-consuming process of tailoring CVs for each application

**For Employers:**

- High volume of unqualified applications to review
- Inconsistent and time-consuming screening processes
- Difficulty writing compelling, bias-free job descriptions
- Challenge in identifying candidates with transferable skills

### 1.3 Solution Overview

| Feature                   | Job Seeker Benefit              | Employer Benefit                      |
| ------------------------- | ------------------------------- | ------------------------------------- |
| CV Upload & Parsing       | Easy document submission        | Standardized candidate data           |
| AI CV Analysis            | Actionable improvement feedback | Pre-screened quality candidates       |
| Skills Extraction         | Understand skill portfolio      | Structured skills taxonomy            |
| Job Matching              | Discover relevant opportunities | Find qualified candidates             |
| Job Description Generator | -                               | Create compelling, inclusive postings |
| Analytics Dashboard       | Track application success       | Monitor hiring funnel metrics         |

### 1.4 Target Market

- **Primary:** Active job seekers in technology, business, and professional services
- **Secondary:** Employers (SMBs and enterprises) in knowledge-worker industries
- **Geographic Focus:** Initially English-speaking markets (US, UK, Canada, Australia)
- **Market Size:** $2.47B ATS market (2025) growing to $3.84B by 2030

### 1.5 Key Differentiators

1. **Comprehensive AI Analysis:** 20+ criteria evaluation vs. basic keyword matching
2. **Dual-Sided Platform:** Serves both job seekers and employers
3. **Bias Detection:** AI-powered inclusive language checking for job descriptions
4. **Transparent Scoring:** Detailed breakdown of match scores with reasoning
5. **Privacy-First Design:** User control over data visibility and sharing

---

## 2. User Personas

### 2.1 Job Seeker Personas

#### Persona 1: Career Transitioner - "Sarah"

| Attribute                 | Details                                                                           |
| ------------------------- | --------------------------------------------------------------------------------- |
| **Demographics**          | 32 years old, Marketing Manager transitioning to Product Management               |
| **Technical Proficiency** | Moderate - comfortable with web applications                                      |
| **Goals**                 | Identify transferable skills, highlight relevant experience, land PM interviews   |
| **Pain Points**           | Unsure how to position marketing experience for PM roles; rejected by ATS systems |
| **Behavior**              | Applies to 10-15 jobs weekly; uses multiple job boards; active on LinkedIn        |
| **Success Criteria**      | Clear guidance on skill gaps; improved interview callback rate                    |

**User Journey Focus:**

- Needs clear skill gap analysis between current experience and target roles
- Values actionable recommendations for upskilling
- Wants to understand which existing skills transfer to new career

#### Persona 2: Recent Graduate - "Alex"

| Attribute                 | Details                                                                  |
| ------------------------- | ------------------------------------------------------------------------ |
| **Demographics**          | 23 years old, Computer Science graduate with limited work experience     |
| **Technical Proficiency** | High - native digital user                                               |
| **Goals**                 | Create first professional CV; stand out with projects and education      |
| **Pain Points**           | Little work experience to showcase; generic CV templates; ATS rejections |
| **Behavior**              | Applies broadly; struggles to customize for each role; price-sensitive   |
| **Success Criteria**      | CV that highlights academic achievements and projects effectively        |

**User Journey Focus:**

- Needs guidance on structuring a CV with limited experience
- Values templates and examples for entry-level positions
- Wants affordable or free core features

#### Persona 3: Senior Professional - "Michael"

| Attribute                 | Details                                                                |
| ------------------------- | ---------------------------------------------------------------------- |
| **Demographics**          | 45 years old, VP of Engineering seeking executive roles                |
| **Technical Proficiency** | Moderate - prefers streamlined interfaces                              |
| **Goals**                 | Condense 20+ years experience; emphasize leadership impact             |
| **Pain Points**           | CV too long; difficulty quantifying strategic impact; ageism concerns  |
| **Behavior**              | Selective in applications; relies on referrals; values confidentiality |
| **Success Criteria**      | Executive-level CV that passes both ATS and human review               |

**User Journey Focus:**

- Needs guidance on prioritizing extensive experience
- Values confidentiality and privacy controls
- Wants industry-specific (executive) CV analysis

#### Persona 4: International Candidate - "Priya"

| Attribute                 | Details                                                                           |
| ------------------------- | --------------------------------------------------------------------------------- |
| **Demographics**          | 28 years old, Data Scientist relocating from India to US                          |
| **Technical Proficiency** | High                                                                              |
| **Goals**                 | Adapt CV for US market; understand local conventions                              |
| **Pain Points**           | Different CV formats; unfamiliar with US job market norms; visa sponsorship needs |
| **Behavior**              | Researches extensively; uses multiple tools; seeks sponsoring employers           |
| **Success Criteria**      | US-formatted CV; matches with visa-sponsoring companies                           |

**User Journey Focus:**

- Needs CV format conversion guidance (CV to resume)
- Values localization of terminology and conventions
- Wants job matching filtered by sponsorship availability

### 2.2 Employer Personas

#### Persona 5: Startup Founder - "David"

| Attribute                 | Details                                                                  |
| ------------------------- | ------------------------------------------------------------------------ |
| **Demographics**          | 35 years old, CEO of 20-person tech startup                              |
| **Technical Proficiency** | High                                                                     |
| **Goals**                 | Build team quickly; find culture-fit candidates; minimize time on hiring |
| **Pain Points**           | No dedicated HR; overwhelmed by applications; poor job descriptions      |
| **Behavior**              | Wants quick results; values automation; budget-conscious                 |
| **Success Criteria**      | Reduced time-to-hire; quality candidates surface quickly                 |

**User Journey Focus:**

- Needs streamlined candidate discovery
- Values AI-generated job descriptions
- Wants affordable pricing for small teams

#### Persona 6: HR Manager - "Jennifer"

| Attribute                 | Details                                                              |
| ------------------------- | -------------------------------------------------------------------- |
| **Demographics**          | 40 years old, HR Manager at mid-size company (500 employees)         |
| **Technical Proficiency** | Moderate                                                             |
| **Goals**                 | Improve hiring efficiency; ensure compliance; reduce bias            |
| **Pain Points**           | Manual screening burden; inconsistent job descriptions; DEI pressure |
| **Behavior**              | Process-oriented; requires audit trails; needs manager buy-in        |
| **Success Criteria**      | Demonstrable reduction in time-to-fill; improved diversity metrics   |

**User Journey Focus:**

- Needs comprehensive analytics and reporting
- Values compliance features and audit trails
- Wants bias detection and inclusive language tools

#### Persona 7: Technical Hiring Manager - "James"

| Attribute                 | Details                                                                    |
| ------------------------- | -------------------------------------------------------------------------- |
| **Demographics**          | 38 years old, Engineering Director at enterprise company                   |
| **Technical Proficiency** | High                                                                       |
| **Goals**                 | Find technically skilled candidates; validate technical depth              |
| **Pain Points**           | Non-technical recruiters miss qualified candidates; skill inflation in CVs |
| **Behavior**              | Wants technical assessment integration; values skills taxonomy accuracy    |
| **Success Criteria**      | Candidates who pass technical screens at higher rates                      |

**User Journey Focus:**

- Needs accurate technical skills extraction
- Values skill proficiency validation
- Wants integration with technical assessment tools

### 2.3 Persona Priority Matrix

| Persona                          | Priority | Frequency of Use | Revenue Potential | Development Focus           |
| -------------------------------- | -------- | ---------------- | ----------------- | --------------------------- |
| Career Transitioner (Sarah)      | High     | Weekly           | Medium            | Skills gap analysis         |
| Recent Graduate (Alex)           | High     | Daily            | Low (freemium)    | Onboarding, templates       |
| Senior Professional (Michael)    | Medium   | Monthly          | High              | Privacy, executive features |
| International Candidate (Priya)  | Medium   | Weekly           | Medium            | Localization                |
| Startup Founder (David)          | High     | Weekly           | High              | Automation, efficiency      |
| HR Manager (Jennifer)            | High     | Daily            | Very High         | Compliance, analytics       |
| Technical Hiring Manager (James) | Medium   | Weekly           | High              | Skills accuracy             |

---

## 3. Feature Specifications

### 3.1 CV Upload System

#### 3.1.1 Feature Overview

The CV Upload System enables job seekers to upload their resume documents for parsing, analysis, and storage. The system must handle various file formats while extracting structured data accurately.

#### 3.1.2 Supported File Formats

| Format         | Extension | Priority          | Notes                                            |
| -------------- | --------- | ----------------- | ------------------------------------------------ |
| PDF            | .pdf      | P0 (Required)     | Most common format; text-based PDFs preferred    |
| Microsoft Word | .docx     | P0 (Required)     | Native document format with styling preservation |
| Word (Legacy)  | .doc      | P1 (Important)    | Legacy format support                            |
| Plain Text     | .txt      | P1 (Important)    | Fallback format, no formatting                   |
| Rich Text      | .rtf      | P2 (Nice to have) | Cross-platform format                            |
| OpenDocument   | .odt      | P2 (Nice to have) | Open-source alternative                          |

#### 3.1.3 File Constraints

| Constraint           | Value                        | Rationale                                |
| -------------------- | ---------------------------- | ---------------------------------------- |
| Maximum file size    | 10 MB                        | Balances usability with server resources |
| Minimum file size    | 1 KB                         | Prevents empty file uploads              |
| Maximum pages        | 10 pages                     | Typical CV length; prevents abuse        |
| Minimum text content | 100 characters               | Ensures meaningful content               |
| Allowed characters   | UTF-8                        | International language support           |
| Image-only PDFs      | Rejected with OCR suggestion | Cannot parse without OCR                 |

#### 3.1.4 Acceptance Criteria

**AC-1: File Upload**

```gherkin
Feature: CV File Upload

  Scenario: Successful PDF upload
    Given I am a logged-in job seeker
    When I upload a valid PDF file under 10MB
    Then the file should be accepted
    And I should see a success message
    And the file should appear in my CV library
    And processing should begin automatically

  Scenario: Rejected file - wrong format
    Given I am a logged-in job seeker
    When I upload a .exe file
    Then the upload should be rejected
    And I should see an error message listing supported formats

  Scenario: Rejected file - oversized
    Given I am a logged-in job seeker
    When I upload a 15MB PDF file
    Then the upload should be rejected
    And I should see "File size exceeds 10MB limit"
```

**AC-2: File Parsing**

```gherkin
Feature: CV Parsing

  Scenario: Successful parsing with high confidence
    Given a valid CV has been uploaded
    When the parsing completes
    Then structured data should be extracted including:
      | Field | Requirement |
      | Name | Required |
      | Email | Required |
      | Phone | Optional |
      | Work Experience | Required (if present) |
      | Education | Required (if present) |
      | Skills | Required (if present) |
    And parsing confidence score should be calculated
    And raw text should be preserved for search

  Scenario: Parsing failure handling
    Given an image-only PDF has been uploaded
    When parsing is attempted
    Then status should change to "FAILED"
    And user should be notified with remediation options
    And option to try OCR processing should be offered
```

#### 3.1.5 Multi-Language Support

| Language | Priority | Support Level               |
| -------- | -------- | --------------------------- |
| English  | P0       | Full parsing and analysis   |
| Spanish  | P1       | Parsing with basic analysis |
| French   | P1       | Parsing with basic analysis |
| German   | P1       | Parsing with basic analysis |
| Mandarin | P2       | Parsing only                |
| Arabic   | P2       | Parsing with RTL support    |

#### 3.1.6 CV Format Handling

The system must recognize and properly parse different CV structures:

| Format Type   | Characteristics                         | Handling                   |
| ------------- | --------------------------------------- | -------------------------- |
| Chronological | Work history in reverse date order      | Default parsing mode       |
| Functional    | Skills-focused, minimal dates           | Enhanced skills extraction |
| Combination   | Hybrid of chronological and functional  | Adaptive parsing           |
| Academic/CV   | Detailed publications, grants, teaching | Extended section detection |
| Creative      | Non-standard layout, graphics           | Best-effort with warnings  |

#### 3.1.7 Technical Requirements

- **Upload Method:** Direct upload or drag-and-drop
- **Progress Indicator:** Real-time upload progress for files >1MB
- **Virus Scanning:** All uploaded files scanned before processing
- **Storage:** Secure cloud storage (AWS S3) with encryption at rest
- **Retention:** Files retained for user-configurable period (default 2 years)
- **Deletion:** Complete file deletion within 30 days of user request

---

### 3.2 AI CV Analysis

#### 3.2.1 Feature Overview

The AI CV Analysis engine evaluates uploaded CVs across multiple dimensions, providing comprehensive feedback, scoring, and actionable recommendations to improve CV effectiveness.

#### 3.2.2 Analysis Dimensions

| Dimension              | Weight | Description                                  |
| ---------------------- | ------ | -------------------------------------------- |
| Content Quality        | 25%    | Relevance, depth, and specificity of content |
| Impact & Achievements  | 20%    | Quantified accomplishments and results       |
| Skills Presentation    | 15%    | Clarity and organization of skills           |
| Experience Relevance   | 15%    | Alignment with typical career progression    |
| Formatting & Structure | 10%    | Visual organization and readability          |
| ATS Compatibility      | 10%    | Technical compatibility with ATS systems     |
| Grammar & Language     | 5%     | Writing quality and professionalism          |

#### 3.2.3 Scoring Methodology

**Overall Score Calculation:**

```
Overall Score = Σ (Dimension Score × Weight)

Where each Dimension Score is 0-100 based on:
- Rubric-based evaluation criteria
- AI confidence weighting
- Industry benchmark comparison
```

**Score Interpretation:**

| Score Range | Grade | Interpretation | Action Required              |
| ----------- | ----- | -------------- | ---------------------------- |
| 90-100      | A+    | Excellent      | Minor optimizations          |
| 80-89       | A     | Very Good      | Polish specific areas        |
| 70-79       | B     | Good           | Address key improvements     |
| 60-69       | C     | Needs Work     | Significant revisions needed |
| Below 60    | D     | Poor           | Major restructuring required |

#### 3.2.4 Feedback Types

**1. Strengths (What's Working)**

- Specific elements that are effective
- Examples from the CV text
- Why these elements work

**2. Weaknesses (Areas for Improvement)**

- Specific issues identified
- Impact on CV effectiveness
- Priority level (High/Medium/Low)

**3. Suggestions (Actionable Recommendations)**

- Concrete improvement steps
- Before/after examples where applicable
- Estimated impact on score

**4. ATS Compatibility Analysis**

- Keyword optimization score
- Format compatibility issues
- Missing standard sections
- Recommendations for ATS optimization

#### 3.2.5 Industry-Specific Analysis

The system provides tailored analysis based on target industry:

| Industry   | Focus Areas                        | Special Criteria                     |
| ---------- | ---------------------------------- | ------------------------------------ |
| Technology | Technical skills depth, projects   | GitHub links, tech stack specificity |
| Finance    | Certifications, quantified results | Regulatory knowledge, deal sizes     |
| Healthcare | Licenses, clinical experience      | HIPAA awareness, patient outcomes    |
| Marketing  | Campaign results, tools            | Portfolio links, channel expertise   |
| Sales      | Revenue impact, quota attainment   | Territory management, deal sizes     |
| Academia   | Publications, research, grants     | H-index, teaching evaluations        |

#### 3.2.6 Acceptance Criteria

**AC-1: Analysis Completion**

```gherkin
Feature: CV Analysis

  Scenario: Complete analysis generation
    Given a CV has been successfully parsed
    When AI analysis is triggered
    Then analysis should complete within 60 seconds
    And overall score (0-100) should be calculated
    And at least 3 strengths should be identified
    And at least 3 improvements should be suggested
    And ATS compatibility score should be provided

  Scenario: Industry-specific analysis
    Given a CV has been parsed
    And user has selected "Technology" as target industry
    When analysis is performed
    Then technical skills should be evaluated against industry standards
    And technology-specific keywords should be checked
    And GitHub/portfolio presence should be noted
```

**AC-2: Feedback Quality**

```gherkin
Feature: Analysis Feedback

  Scenario: Actionable recommendations
    Given analysis has been completed
    When user views recommendations
    Then each recommendation should include:
      | Element | Requirement |
      | Specific issue | Clear problem statement |
      | Location | Where in CV (if applicable) |
      | Suggestion | Concrete improvement action |
      | Example | Before/after when possible |
      | Priority | High/Medium/Low |
      | Impact | Estimated score improvement |
```

#### 3.2.7 Analysis Types

| Analysis Type     | Description                       | Trigger             |
| ----------------- | --------------------------------- | ------------------- |
| OVERALL_SCORE     | Comprehensive quality assessment  | Automatic on upload |
| SKILL_ASSESSMENT  | Individual skill evaluation       | Automatic           |
| EXPERIENCE_REVIEW | Work history analysis             | Automatic           |
| FORMAT_CHECK      | Document structure review         | Automatic           |
| ATS_COMPATIBILITY | ATS optimization score            | Automatic           |
| IMPROVEMENT_TIPS  | Actionable suggestions            | Automatic           |
| KEYWORD_ANALYSIS  | Industry keyword presence         | On-demand           |
| CAREER_TRAJECTORY | Career progression analysis       | On-demand           |
| JOB_SPECIFIC      | Tailored for specific job posting | User-triggered      |

---

### 3.3 Skills Extraction

#### 3.3.1 Feature Overview

The Skills Extraction system identifies, categorizes, and assesses skills mentioned in CVs, creating a structured skills profile that enables accurate job matching and gap analysis.

#### 3.3.2 Skill Taxonomy

**Level 1: Skill Categories**

| Category       | Description                  | Examples                                 |
| -------------- | ---------------------------- | ---------------------------------------- |
| Technical      | Hard skills in technology    | Programming languages, tools, frameworks |
| Domain         | Industry-specific knowledge  | Financial modeling, clinical research    |
| Soft           | Interpersonal and behavioral | Leadership, communication, teamwork      |
| Certifications | Formal credentials           | AWS Certified, PMP, CPA                  |
| Languages      | Communication languages      | English, Spanish, Mandarin               |

**Level 2: Subcategories (Technical Example)**

| Subcategory           | Examples                             |
| --------------------- | ------------------------------------ |
| Programming Languages | Python, JavaScript, Java, C++, Go    |
| Frontend Development  | React, Vue, Angular, HTML, CSS       |
| Backend Development   | Node.js, Django, Spring, Express     |
| Databases             | PostgreSQL, MongoDB, MySQL, Redis    |
| Cloud Platforms       | AWS, Azure, GCP, Vercel              |
| DevOps                | Docker, Kubernetes, CI/CD, Terraform |
| Data Science          | TensorFlow, PyTorch, Pandas, SQL     |
| Mobile Development    | React Native, Swift, Kotlin, Flutter |

#### 3.3.3 Proficiency Level Detection

| Level        | Indicators                                                 | Years (Typical) |
| ------------ | ---------------------------------------------------------- | --------------- |
| Beginner     | "Familiar with", "Basic knowledge", coursework             | 0-1 years       |
| Intermediate | "Worked with", "Experience in", project work               | 1-3 years       |
| Advanced     | "Proficient in", "Strong background", significant projects | 3-5 years       |
| Expert       | "Expert in", "Led development", architecture decisions     | 5+ years        |

**Proficiency Detection Signals:**

- Explicit mentions ("Expert in Python")
- Context analysis (led vs. participated)
- Frequency of mention
- Depth of described work
- Recency of use
- Certification level

#### 3.3.4 Skill Validation Mechanisms

| Mechanism            | Description                                   | Confidence Boost |
| -------------------- | --------------------------------------------- | ---------------- |
| Context Verification | Skill mentioned with specific project/outcome | +15%             |
| Recency Check        | Skill used in recent role (< 2 years)         | +10%             |
| Certification Match  | Formal certification validates skill          | +20%             |
| Multiple Mentions    | Skill appears in multiple contexts            | +10%             |
| Quantified Impact    | Metrics associated with skill use             | +15%             |

#### 3.3.5 Acceptance Criteria

**AC-1: Skill Extraction**

```gherkin
Feature: Skills Extraction

  Scenario: Extract technical skills
    Given a software developer CV has been parsed
    When skills extraction is performed
    Then all programming languages mentioned should be identified
    And proficiency levels should be inferred
    And years of experience should be estimated where possible
    And confidence score should be provided for each skill

  Scenario: Handle skill aliases
    Given a CV mentions "React.js"
    When skills extraction is performed
    Then it should map to canonical "React" skill
    And related skills (JavaScript, Frontend) should be inferred
```

**AC-2: Proficiency Assessment**

```gherkin
Feature: Skill Proficiency

  Scenario: Determine proficiency from context
    Given a CV states "Led team of 5 engineers in Python development"
    When proficiency is assessed
    Then Python proficiency should be "Advanced" or "Expert"
    And leadership soft skill should be identified
    And confidence score should reflect contextual evidence
```

#### 3.3.6 Technical Requirements

- **Skill Database:** 10,000+ skills with aliases and relationships
- **Extraction Accuracy:** >90% precision for common skills
- **Processing Time:** <10 seconds per CV
- **Alias Resolution:** Map variations to canonical names
- **Hierarchy Support:** Skills linked to parent/child relationships
- **Custom Skills:** Allow user-defined skills with manual validation

---

### 3.4 Job Matching

#### 3.4.1 Feature Overview

The Job Matching system uses AI algorithms to connect job seekers with relevant opportunities and help employers discover qualified candidates, providing transparent match scores with detailed explanations.

#### 3.4.2 Matching Algorithm Factors

| Factor           | Weight | Description                                           |
| ---------------- | ------ | ----------------------------------------------------- |
| Skills Match     | 40%    | Overlap between candidate skills and job requirements |
| Experience Match | 25%    | Years and level alignment                             |
| Location Match   | 15%    | Geographic/remote preference alignment                |
| Semantic Match   | 20%    | AI-powered relevance beyond keywords                  |

#### 3.4.3 Skills Matching Methodology

**Required vs. Preferred Skills:**

| Skill Importance         | Weight Multiplier | Penalty for Missing    |
| ------------------------ | ----------------- | ---------------------- |
| Required (Must-have)     | 1.5x              | -20 points per missing |
| Preferred (Nice-to-have) | 1.0x              | -5 points per missing  |
| Bonus                    | 0.5x              | +5 points per match    |

**Proficiency Matching:**

| Job Requirement | Candidate Level | Score  |
| --------------- | --------------- | ------ |
| Beginner        | Beginner+       | 100%   |
| Intermediate    | Beginner        | 60%    |
| Intermediate    | Intermediate+   | 100%   |
| Advanced        | Beginner        | 30%    |
| Advanced        | Intermediate    | 70%    |
| Advanced        | Advanced+       | 100%   |
| Expert          | Below Expert    | 50-80% |
| Expert          | Expert          | 100%   |

#### 3.4.4 Experience Matching

| Job Level | Expected Years | Acceptable Range |
| --------- | -------------- | ---------------- |
| Entry     | 0-2            | 0-3 years        |
| Junior    | 1-3            | 0-4 years        |
| Mid       | 3-5            | 2-7 years        |
| Senior    | 5-8            | 4-10 years       |
| Lead      | 7-10           | 6-15 years       |
| Executive | 10+            | 8+ years         |

**Experience Score Calculation:**

- Exact match: 100%
- Within range: 80-100% (scaled)
- Underqualified: 40-80% (based on gap)
- Overqualified: 60-90% (slight penalty for mismatch)

#### 3.4.5 Location Matching

| Job Policy | Candidate Preference | Score |
| ---------- | -------------------- | ----- |
| Remote     | Any                  | 100%  |
| Hybrid     | Remote preferred     | 80%   |
| Hybrid     | Hybrid preferred     | 100%  |
| Hybrid     | On-site preferred    | 90%   |
| On-site    | Same city            | 100%  |
| On-site    | Willing to relocate  | 70%   |
| On-site    | Remote only          | 20%   |

#### 3.4.6 Match Score Interpretation

| Score    | Recommendation  | UI Indicator                |
| -------- | --------------- | --------------------------- |
| 90-100   | Strong Match    | Green badge                 |
| 75-89    | Good Match      | Light green badge           |
| 60-74    | Potential Match | Yellow badge                |
| 45-59    | Weak Match      | Orange badge                |
| Below 45 | Poor Match      | Gray (not shown by default) |

#### 3.4.7 Match Explanation

Each match includes:

1. **Overall Score** - Weighted aggregate
2. **Score Breakdown** - Individual factor scores
3. **Matched Skills** - Skills that align
4. **Missing Skills** - Required skills not found
5. **Transferable Skills** - Related skills that may apply
6. **Strengths** - Why this candidate/job is a good fit
7. **Considerations** - Potential concerns or gaps
8. **Interview Tips** - Suggested topics to explore (for employers)

#### 3.4.8 Acceptance Criteria

**AC-1: Match Calculation**

```gherkin
Feature: Job Matching

  Scenario: Calculate match score
    Given a candidate CV with skills [Python, AWS, PostgreSQL]
    And a job requiring [Python (Required), AWS (Required), Docker (Preferred)]
    When match score is calculated
    Then overall score should reflect:
      | Component | Score |
      | Skills Match | ~80% (missing Docker) |
      | Skill-weighted score | Based on weights |
    And match explanation should list:
      | Matched: Python, AWS |
      | Missing: Docker |
      | Transferable: PostgreSQL -> Databases |

  Scenario: Rank multiple matches
    Given a candidate has 10 potential job matches
    When matches are calculated
    Then jobs should be ranked by overall score descending
    And each match should include score breakdown
    And pagination should be supported
```

**AC-2: Match Freshness**

```gherkin
Feature: Match Updates

  Scenario: Recalculate on CV update
    Given a candidate updates their CV with new skills
    When the CV is re-analyzed
    Then all existing matches should be recalculated
    And new potential matches should be identified
    And candidate should be notified of improved matches
```

---

### 3.5 Employer Features

#### 3.5.1 Feature Overview

Employer features enable companies to post jobs, search candidates, manage applications, and gain insights into their hiring funnel through an intuitive dashboard.

#### 3.5.2 Job Posting Workflow

**Status Flow:**

```
DRAFT → REVIEW → ACTIVE → PAUSED → CLOSED
                    ↓        ↓
                  FILLED   FILLED
```

**Job Posting Fields:**

| Field                | Required    | Validation                             |
| -------------------- | ----------- | -------------------------------------- |
| Job Title            | Yes         | 5-100 characters                       |
| Description          | Yes         | 100-10,000 characters                  |
| Location             | Yes         | City/Country or "Remote"               |
| Remote Policy        | Yes         | On-site/Hybrid/Remote                  |
| Employment Type      | Yes         | Full-time/Part-time/Contract/etc.      |
| Experience Level     | Yes         | Entry/Junior/Mid/Senior/Lead/Executive |
| Salary Range         | Recommended | Min/Max with currency                  |
| Required Skills      | Yes         | At least 1 skill                       |
| Preferred Skills     | No          | Optional skills                        |
| Department           | No          | Organizational unit                    |
| Reports To           | No          | Reporting structure                    |
| Benefits             | No          | Perks and benefits list                |
| Application Deadline | No          | Date/time                              |

#### 3.5.3 Candidate Search & Filtering

**Search Capabilities:**

| Filter       | Type              | Description                |
| ------------ | ----------------- | -------------------------- |
| Skills       | Multi-select      | Filter by required skills  |
| Experience   | Range             | Years of experience        |
| Location     | Location + radius | Geographic filtering       |
| Availability | Select            | Immediate/1 month/3 months |
| Education    | Multi-select      | Degree level               |
| Keywords     | Text              | Free-text search in CV     |
| Match Score  | Range             | Minimum match percentage   |
| Status       | Select            | Application status filter  |

**Search Results Display:**

- Candidate summary card (anonymized until interested)
- Match score with breakdown
- Key skills highlighted
- Experience summary
- Action buttons (View, Shortlist, Contact)

#### 3.5.4 Application Management

**Application Status Flow:**

```
PENDING → REVIEWED → SHORTLISTED → CONTACTED → INTERVIEWED → OFFERED → HIRED
                                                    ↓            ↓
                                               REJECTED     WITHDRAWN
```

**Bulk Actions:**

- Mass status updates
- Bulk email communications
- Export candidate list
- Archive applications

#### 3.5.5 Analytics & Reporting

**Dashboard Metrics:**

| Metric              | Description                | Visualization      |
| ------------------- | -------------------------- | ------------------ |
| Active Jobs         | Number of published jobs   | Counter            |
| Total Applications  | Applications received      | Counter with trend |
| Time to Fill        | Average days to hire       | Line chart         |
| Application Sources | Where candidates come from | Pie chart          |
| Funnel Conversion   | Stage-by-stage progression | Funnel chart       |
| Top Performing Jobs | Highest application volume | Bar chart          |
| Candidate Quality   | Average match scores       | Gauge              |

**Exportable Reports:**

- Application summary (CSV, Excel)
- Candidate comparison matrix
- Hiring funnel analysis
- DEI metrics (anonymized)

#### 3.5.6 Acceptance Criteria

**AC-1: Job Posting**

```gherkin
Feature: Job Posting

  Scenario: Create and publish job
    Given I am logged in as an employer
    When I create a job posting with required fields
    And I click "Publish"
    Then job status should change to "ACTIVE"
    And job should appear in public job listings
    And matching should be triggered for relevant candidates
    And creation should be logged in audit trail

  Scenario: Job posting validation
    Given I am creating a job posting
    When I try to publish without required fields
    Then validation errors should be displayed
    And job should remain in DRAFT status
    And specific missing fields should be highlighted
```

**AC-2: Candidate Search**

```gherkin
Feature: Candidate Search

  Scenario: Search with multiple filters
    Given I am an employer with active job postings
    When I search candidates with filters:
      | Filter | Value |
      | Skills | Python, AWS |
      | Experience | 3-7 years |
      | Location | New York, 50 miles |
    Then results should match all filter criteria
    And results should be sorted by match score
    And candidate details should be anonymized until shortlisted
```

---

### 3.6 AI Job Description Generator

#### 3.6.1 Feature Overview

The AI Job Description Generator creates professional, compelling, and inclusive job postings from minimal input, helping employers write effective descriptions quickly while avoiding biased language.

#### 3.6.2 Input Parameters

**Required Inputs:**

| Parameter            | Description              | Example                     |
| -------------------- | ------------------------ | --------------------------- |
| Job Title            | Role title               | "Senior Software Engineer"  |
| Experience Level     | Seniority                | Senior                      |
| Key Responsibilities | Main duties (3-10 items) | "Design and implement APIs" |
| Required Skills      | Must-have skills         | Python, AWS, PostgreSQL     |

**Optional Inputs:**

| Parameter           | Description         | Example                      |
| ------------------- | ------------------- | ---------------------------- |
| Preferred Skills    | Nice-to-have skills | Docker, Kubernetes           |
| Department          | Team/division       | Engineering                  |
| Location            | Work location       | "San Francisco, CA"          |
| Remote Policy       | Work arrangement    | Hybrid                       |
| Salary Range        | Compensation        | $150,000-$180,000            |
| Company Description | About the company   | "Fast-growing fintech..."    |
| Culture Keywords    | Culture descriptors | "Collaborative, innovative"  |
| Benefits            | Perks to highlight  | "Unlimited PTO, equity"      |
| Team Size           | Team context        | "Join a team of 8 engineers" |

#### 3.6.3 Output Format

**Generated Sections:**

| Section                     | Description                     |
| --------------------------- | ------------------------------- |
| Opening Hook                | Engaging introduction paragraph |
| About the Role              | Role overview and impact        |
| Responsibilities            | Formatted bullet list           |
| Requirements                | Required qualifications         |
| Preferred Qualifications    | Nice-to-have items              |
| Benefits & Perks            | Compensation and benefits       |
| About the Company           | Company description             |
| Equal Opportunity Statement | EEO/DEI commitment              |

#### 3.6.4 Bias Detection & Inclusive Language

The generator includes real-time bias detection:

**Detected Issues:**

| Category       | Examples                                         | Replacement Suggestions                      |
| -------------- | ------------------------------------------------ | -------------------------------------------- |
| Gender-coded   | "Rockstar", "Ninja", "Man-hours"                 | "Top performer", "Expert", "Person-hours"    |
| Age-biased     | "Young and energetic", "Digital native"          | "Enthusiastic", "Technologically proficient" |
| Ability-biased | "Must be able to lift 50lbs" (when not required) | Remove or specify as essential function      |
| Cultural bias  | "Native English speaker"                         | "Fluent in English"                          |
| Exclusionary   | "Recent graduate only"                           | "Entry-level candidates welcome"             |

**Inclusivity Score:**

- 90-100: Highly inclusive
- 70-89: Mostly inclusive (minor suggestions)
- 50-69: Needs revision (bias detected)
- Below 50: Significant revision required

#### 3.6.5 Compliance Considerations

| Regulation       | Requirements                    | Implementation                    |
| ---------------- | ------------------------------- | --------------------------------- |
| EEOC             | Non-discriminatory language     | Bias detection engine             |
| ADA              | Essential functions clarity     | Prompts for physical requirements |
| Pay Transparency | Salary disclosure (some states) | Salary field encouragement        |
| GDPR             | Data handling disclosure        | Privacy notice section            |

#### 3.6.6 Customization Options

| Option      | Description                               |
| ----------- | ----------------------------------------- |
| Tone        | Professional, Casual, Startup, Enterprise |
| Length      | Concise, Standard, Detailed               |
| Template    | Industry-specific templates               |
| Brand Voice | Custom brand guidelines                   |
| Language    | Output language selection                 |

#### 3.6.7 Acceptance Criteria

**AC-1: Generation**

```gherkin
Feature: Job Description Generation

  Scenario: Generate from minimal input
    Given I provide job title and key responsibilities
    When I click "Generate Description"
    Then a complete job description should be created
    And all standard sections should be populated
    And description should be editable
    And inclusivity score should be displayed

  Scenario: Bias detection and correction
    Given I manually add "Looking for young, hungry candidates"
    When bias check is performed
    Then warning should be displayed
    And specific biased phrases should be highlighted
    And alternative suggestions should be provided
```

**AC-2: Customization**

```gherkin
Feature: Description Customization

  Scenario: Apply brand template
    Given employer has saved brand guidelines
    When generating job description
    Then company description should be auto-populated
    And tone should match brand guidelines
    And EEO statement should be included
```

---

## 4. User Stories

### 4.1 Job Seeker Stories

#### Epic: CV Management

| ID    | Story                                                                                               | Priority | Acceptance Criteria                                 |
| ----- | --------------------------------------------------------------------------------------------------- | -------- | --------------------------------------------------- |
| JS-01 | As a job seeker, I want to upload my CV so that I can receive AI analysis                           | P0       | CV uploaded, parsed, analysis triggered             |
| JS-02 | As a job seeker, I want to see my CV analysis results so that I can improve my CV                   | P0       | Score displayed, feedback shown, suggestions listed |
| JS-03 | As a job seeker, I want to download my CV with suggestions so that I can create an improved version | P1       | Export with tracked changes                         |
| JS-04 | As a job seeker, I want to manage multiple CVs so that I can tailor applications                    | P1       | CRUD operations on CV library                       |
| JS-05 | As a job seeker, I want to set one CV as primary so that it's used for matching                     | P1       | Primary flag, default selection                     |

#### Epic: Job Discovery

| ID    | Story                                                                                         | Priority | Acceptance Criteria              |
| ----- | --------------------------------------------------------------------------------------------- | -------- | -------------------------------- |
| JS-06 | As a job seeker, I want to see jobs matching my skills so that I find relevant opportunities  | P0       | Match list, score displayed      |
| JS-07 | As a job seeker, I want to understand why a job matches my profile so that I can evaluate fit | P0       | Score breakdown, skill analysis  |
| JS-08 | As a job seeker, I want to filter jobs by criteria so that I find suitable positions          | P1       | Multi-filter search              |
| JS-09 | As a job seeker, I want to save interesting jobs so that I can apply later                    | P1       | Favorites/saved jobs list        |
| JS-10 | As a job seeker, I want to apply to jobs directly so that I can submit applications           | P1       | One-click apply, status tracking |

#### Epic: Skills & Career

| ID    | Story                                                                                      | Priority | Acceptance Criteria           |
| ----- | ------------------------------------------------------------------------------------------ | -------- | ----------------------------- |
| JS-11 | As a job seeker, I want to see my extracted skills so that I understand my profile         | P0       | Skills list with proficiency  |
| JS-12 | As a job seeker, I want to identify skill gaps for target roles so that I can upskill      | P1       | Gap analysis, recommendations |
| JS-13 | As a job seeker, I want to manually edit my skills so that I can correct extraction errors | P1       | Edit/add/remove skills        |
| JS-14 | As a career changer, I want to see transferable skills so that I can pivot careers         | P2       | Cross-domain skill mapping    |

### 4.2 Employer Stories

#### Epic: Job Management

| ID    | Story                                                                                             | Priority | Acceptance Criteria         |
| ----- | ------------------------------------------------------------------------------------------------- | -------- | --------------------------- |
| EM-01 | As an employer, I want to post jobs so that I can attract candidates                              | P0       | Job creation, publication   |
| EM-02 | As an employer, I want to use AI to write job descriptions so that I save time                    | P0       | Description generation      |
| EM-03 | As an employer, I want to check my job descriptions for bias so that I attract diverse candidates | P1       | Bias detection, suggestions |
| EM-04 | As an employer, I want to manage multiple job postings so that I track all openings               | P1       | Job dashboard               |
| EM-05 | As an employer, I want to pause/close job postings so that I control visibility                   | P1       | Status management           |

#### Epic: Candidate Discovery

| ID    | Story                                                                                                | Priority | Acceptance Criteria  |
| ----- | ---------------------------------------------------------------------------------------------------- | -------- | -------------------- |
| EM-06 | As an employer, I want to see matched candidates for my jobs so that I find talent                   | P0       | Match list, scoring  |
| EM-07 | As an employer, I want to search all candidates so that I discover passive talent                    | P1       | Global search        |
| EM-08 | As an employer, I want to filter candidates by skills and experience so that I find qualified people | P1       | Advanced filtering   |
| EM-09 | As an employer, I want to understand match scores so that I prioritize outreach                      | P1       | Score explanation    |
| EM-10 | As an employer, I want to shortlist candidates so that I can track interest                          | P1       | Shortlist management |

#### Epic: Application Management

| ID    | Story                                                                                | Priority | Acceptance Criteria     |
| ----- | ------------------------------------------------------------------------------------ | -------- | ----------------------- |
| EM-11 | As an employer, I want to review applications so that I can evaluate candidates      | P0       | Application queue       |
| EM-12 | As an employer, I want to update application status so that I track progress         | P0       | Status updates, history |
| EM-13 | As an employer, I want to add notes to candidates so that I remember feedback        | P1       | Notes/comments system   |
| EM-14 | As an employer, I want to communicate with candidates so that I schedule interviews  | P1       | Messaging system        |
| EM-15 | As an employer, I want to export candidate data so that I share with hiring managers | P2       | Data export             |

#### Epic: Analytics

| ID    | Story                                                                               | Priority | Acceptance Criteria |
| ----- | ----------------------------------------------------------------------------------- | -------- | ------------------- |
| EM-16 | As an employer, I want to see hiring analytics so that I improve my process         | P1       | Dashboard metrics   |
| EM-17 | As an employer, I want to track time-to-fill so that I measure efficiency           | P1       | Time tracking       |
| EM-18 | As an employer, I want to see application source data so that I optimize recruiting | P2       | Source attribution  |

### 4.3 Admin Stories

| ID    | Story                                                                         | Priority | Acceptance Criteria |
| ----- | ----------------------------------------------------------------------------- | -------- | ------------------- |
| AD-01 | As an admin, I want to manage user accounts so that I handle support issues   | P1       | User management     |
| AD-02 | As an admin, I want to view system metrics so that I monitor health           | P1       | System dashboard    |
| AD-03 | As an admin, I want to manage the skills taxonomy so that I maintain accuracy | P2       | Taxonomy management |
| AD-04 | As an admin, I want to configure system settings so that I tune behavior      | P2       | Settings management |

---

## 5. Non-Functional Requirements

### 5.1 Performance Requirements

| Metric                 | Target       | Measurement     |
| ---------------------- | ------------ | --------------- |
| Page Load Time         | < 2 seconds  | 90th percentile |
| API Response Time      | < 500ms      | 95th percentile |
| CV Upload Processing   | < 3 seconds  | File < 5MB      |
| CV Analysis Completion | < 60 seconds | Full analysis   |
| Match Calculation      | < 5 seconds  | Single match    |
| Search Results         | < 1 second   | Filtered search |
| Concurrent Users       | 10,000+      | Peak capacity   |
| Database Queries       | < 100ms      | 95th percentile |

### 5.2 Scalability Requirements

| Component    | Initial Capacity | Scale Target         | Strategy              |
| ------------ | ---------------- | -------------------- | --------------------- |
| Web Servers  | 2 instances      | 10 instances         | Horizontal auto-scale |
| AI Service   | 1 instance       | 5 instances          | Queue-based scaling   |
| Database     | Single primary   | Primary + 3 replicas | Read replicas         |
| File Storage | 100GB            | 10TB                 | S3 with CDN           |
| Search Index | 100K documents   | 10M documents        | Elasticsearch cluster |

### 5.3 Security Requirements

#### 5.3.1 Authentication & Authorization

| Requirement        | Implementation                                              |
| ------------------ | ----------------------------------------------------------- |
| Password Policy    | Min 8 chars, complexity requirements, bcrypt hash (cost 12) |
| Session Management | JWT tokens, 1-hour access, 7-day refresh, HTTP-only cookies |
| Multi-Factor Auth  | Optional TOTP, required for employers                       |
| Role-Based Access  | CANDIDATE, EMPLOYER, ADMIN roles with granular permissions  |
| OAuth Support      | Google, LinkedIn, GitHub SSO options                        |

#### 5.3.2 Data Protection

| Requirement           | Implementation                                               |
| --------------------- | ------------------------------------------------------------ |
| Encryption at Rest    | AES-256 for files, PostgreSQL encryption                     |
| Encryption in Transit | TLS 1.3 minimum                                              |
| PII Handling          | Pseudonymization option, redaction before AI processing      |
| Data Retention        | User-configurable, default 2 years, full deletion on request |
| Backup                | Daily backups, 30-day retention, cross-region replication    |

#### 5.3.3 Compliance

| Regulation    | Requirements                                            |
| ------------- | ------------------------------------------------------- |
| GDPR          | Data portability, right to deletion, consent management |
| CCPA          | California consumer rights, data disclosure             |
| SOC 2 Type II | Security controls, annual audit                         |
| EEOC          | Non-discriminatory algorithms, audit trails             |

### 5.4 Accessibility Requirements

**Target Standard:** WCAG 2.2 Level AA compliance

| Category       | Requirements                                              |
| -------------- | --------------------------------------------------------- |
| Perceivable    | Alt text for images, color contrast 4.5:1, resizable text |
| Operable       | Keyboard navigation, focus indicators, no time limits     |
| Understandable | Clear labels, error prevention, consistent navigation     |
| Robust         | Valid HTML, ARIA labels, screen reader compatibility      |

**Specific Requirements:**

- All forms must have associated labels
- Error messages must be descriptive and programmatically associated
- CV upload must work with keyboard only
- Color must not be the only method of conveying information
- Documents must be accessible or have accessible alternatives
- All interactive elements must have visible focus states

**Testing Requirements:**

- Automated testing with axe-core
- Manual testing with NVDA/JAWS screen readers
- Keyboard-only navigation testing
- Color blindness simulation testing

### 5.5 Availability Requirements

| Metric                         | Target                          |
| ------------------------------ | ------------------------------- |
| Uptime SLA                     | 99.9% (8.7 hours downtime/year) |
| Planned Maintenance            | < 4 hours/month, off-peak hours |
| Recovery Time Objective (RTO)  | < 1 hour                        |
| Recovery Point Objective (RPO) | < 15 minutes                    |
| Disaster Recovery              | Multi-region failover           |

### 5.6 Monitoring & Observability

| Component              | Tool              | Metrics                            |
| ---------------------- | ----------------- | ---------------------------------- |
| Application Monitoring | DataDog/New Relic | Response times, errors, throughput |
| Infrastructure         | CloudWatch        | CPU, memory, disk, network         |
| Logging                | ELK Stack         | Centralized logs, search, alerting |
| Tracing                | Jaeger            | Distributed request tracing        |
| Uptime                 | PagerDuty         | Alerts, on-call rotation           |

### 5.7 Internationalization Requirements

| Feature      | Initial Support                     | Future Support          |
| ------------ | ----------------------------------- | ----------------------- |
| UI Languages | English                             | Spanish, French, German |
| CV Languages | Multi-language parsing              | All major languages     |
| Date Formats | Localized                           | Full i18n               |
| Currency     | USD default, multi-currency display | Regional defaults       |
| Time Zones   | User preference                     | Automatic detection     |

---

## 6. Competitive Analysis

### 6.1 Direct Competitors

#### ResumeWorded

| Aspect      | Strengths                           | Weaknesses              | Our Differentiation     |
| ----------- | ----------------------------------- | ----------------------- | ----------------------- |
| CV Analysis | Line-by-line feedback, 20+ criteria | Job seeker focused only | Dual-sided platform     |
| LinkedIn    | LinkedIn profile optimization       | No employer features    | Full hiring workflow    |
| Pricing     | Freemium model                      | Limited free features   | More generous free tier |
| Rating      | 4.8/5 Trustpilot                    | -                       | -                       |

#### Jobscan

| Aspect       | Strengths                   | Weaknesses             | Our Differentiation |
| ------------ | --------------------------- | ---------------------- | ------------------- |
| ATS Matching | Excellent keyword matching  | Very limited free plan | Better free tier    |
| Job-Specific | Tailors to job descriptions | $49.95/month premium   | More affordable     |
| Rating       | 4.5/5 Trustpilot            | -                      | -                   |

#### Zety/MyPerfectResume

| Aspect          | Strengths              | Weaknesses          | Our Differentiation   |
| --------------- | ---------------------- | ------------------- | --------------------- |
| Templates       | Large template library | AI less advanced    | AI-first approach     |
| User Experience | Guided builder         | Generic suggestions | Personalized feedback |
| Market Position | Established brand      | Dated technology    | Modern tech stack     |

### 6.2 Indirect Competitors

| Competitor         | Category             | Overlap                 | Differentiation       |
| ------------------ | -------------------- | ----------------------- | --------------------- |
| LinkedIn           | Professional network | Job discovery, profiles | CV focus, AI analysis |
| Indeed             | Job board            | Job listings            | CV analysis, matching |
| Workday/Greenhouse | ATS                  | Employer tools          | Job seeker features   |
| Glassdoor          | Company reviews      | Job discovery           | CV focus              |

### 6.3 Competitive Positioning

**Our Unique Value Proposition:**

1. **Dual-sided Platform:** Serves both job seekers and employers
2. **AI-First Analysis:** Comprehensive, not just keyword matching
3. **Transparent Matching:** Explainable match scores
4. **Bias Detection:** Inclusive language tools for employers
5. **Modern UX:** Clean, fast, accessible interface
6. **Privacy Controls:** User-controlled data visibility

---

## 7. Edge Cases & Error Handling

### 7.1 CV Upload Edge Cases

| Edge Case                     | Detection                   | Handling                        |
| ----------------------------- | --------------------------- | ------------------------------- |
| Image-only PDF                | No extractable text         | Reject with OCR recommendation  |
| Password-protected PDF        | Cannot open                 | Reject with clear message       |
| Corrupted file                | Parse failure               | Retry, then reject with error   |
| Multiple CVs in one file      | Document structure analysis | Process first, warn user        |
| Non-CV document               | Content analysis            | Reject with explanation         |
| Extremely long CV (>20 pages) | Page count check            | Warn and process first 10 pages |
| Mixed languages               | Language detection          | Process with confidence warning |
| Special characters            | Encoding detection          | Normalize to UTF-8              |
| Very short CV (<100 chars)    | Content length check        | Reject as insufficient          |

### 7.2 AI Analysis Edge Cases

| Edge Case               | Detection            | Handling                              |
| ----------------------- | -------------------- | ------------------------------------- |
| Unparseable structure   | Low confidence score | Return partial analysis with warnings |
| Missing sections        | Section detection    | Note missing sections in feedback     |
| Unusual career path     | Pattern detection    | Adapt analysis, note in feedback      |
| Non-traditional CV      | Format detection     | Best-effort analysis with disclaimer  |
| AI service timeout      | 60-second timeout    | Retry once, queue for later           |
| Ambiguous skills        | Low confidence       | Ask user to confirm                   |
| Conflicting information | Consistency check    | Flag for user review                  |

### 7.3 Job Matching Edge Cases

| Edge Case                | Detection                 | Handling                                  |
| ------------------------ | ------------------------- | ----------------------------------------- |
| No matching jobs         | Match score all <40%      | Show "No strong matches" with suggestions |
| No matching candidates   | Empty result set          | Suggest relaxing criteria                 |
| Skill not in taxonomy    | Unknown skill             | Create temporary skill, flag for review   |
| Location mismatch        | Zero location matches     | Expand search, suggest remote options     |
| Overqualified candidate  | Experience >> requirement | Flag as overqualified, still show match   |
| Underqualified candidate | Experience << requirement | Calculate gap, show with warning          |

### 7.4 Error Message Guidelines

| Error Type       | Tone       | Include                      | Example                                                                  |
| ---------------- | ---------- | ---------------------------- | ------------------------------------------------------------------------ |
| Validation Error | Helpful    | What's wrong, how to fix     | "Please enter a valid email address"                                     |
| System Error     | Apologetic | What happened, next steps    | "We couldn't process your CV. Please try again or contact support."      |
| Permission Error | Clear      | Why denied, what to do       | "You don't have permission to view this. Please contact the job poster." |
| Not Found        | Helpful    | What's missing, alternatives | "This job posting no longer exists. View similar jobs?"                  |

---

## 8. Assumptions & Constraints

### 8.1 Assumptions

| Category      | Assumption                                      | Impact if Wrong              |
| ------------- | ----------------------------------------------- | ---------------------------- |
| Technology    | OpenAI API remains available and cost-effective | Need alternative AI provider |
| Market        | Job seekers value AI-powered feedback           | Lower adoption, pivot needed |
| User Behavior | Users willing to upload CVs to cloud service    | Privacy features critical    |
| Competition   | No major player launches identical product      | Accelerate differentiation   |
| Regulatory    | AI in hiring remains legal with safeguards      | Compliance pivots needed     |

### 8.2 Constraints

| Category  | Constraint                         | Mitigation                 |
| --------- | ---------------------------------- | -------------------------- |
| Budget    | $500/month AI API budget initially | Caching, cost optimization |
| Timeline  | MVP in 3 months                    | Phased feature release     |
| Team Size | Small development team             | Prioritize core features   |
| Technical | Dependent on third-party AI APIs   | Multi-provider fallback    |
| Legal     | GDPR/CCPA compliance required      | Privacy-first design       |

### 8.3 Dependencies

| Dependency | Type           | Risk   | Mitigation            |
| ---------- | -------------- | ------ | --------------------- |
| OpenAI API | External       | Medium | Anthropic fallback    |
| AWS S3     | External       | Low    | Multi-cloud option    |
| PostgreSQL | Infrastructure | Low    | Managed service       |
| SendGrid   | External       | Low    | Alternative SMTP      |
| Vercel     | Hosting        | Low    | Portable architecture |

---

## 9. Out of Scope

### 9.1 Not Included in MVP

| Feature                  | Rationale                            | Future Phase |
| ------------------------ | ------------------------------------ | ------------ |
| Video interviews         | Complexity, market validation needed | Phase 2      |
| Skills assessments       | Requires significant development     | Phase 2      |
| Mobile native apps       | Web responsive sufficient initially  | Phase 3      |
| ATS integrations         | Partnership dependent                | Phase 2      |
| Background checks        | Third-party integration              | Phase 3      |
| Salary negotiation tools | Lower priority                       | Phase 3      |
| Interview scheduling     | Calendar integration complexity      | Phase 2      |
| Employee referrals       | B2B feature                          | Phase 2      |

### 9.2 Explicit Exclusions

| Feature                          | Reason                         |
| -------------------------------- | ------------------------------ |
| Resume writing service           | Outside core value proposition |
| Career coaching                  | Requires human experts         |
| Job board aggregation            | Copyright/scraping concerns    |
| Automated application submission | Ethical/legal concerns         |
| Social media analysis            | Privacy concerns               |

---

## 10. Success Metrics

### 10.1 Primary KPIs

| Metric               | Target (6 months)         | Measurement        |
| -------------------- | ------------------------- | ------------------ |
| Monthly Active Users | 10,000                    | DAU/MAU            |
| CV Uploads           | 5,000/month               | Upload count       |
| Jobs Posted          | 500/month                 | Job creation       |
| Match Rate           | 60% users find 5+ matches | Match distribution |
| User Satisfaction    | NPS > 40                  | Survey scores      |

### 10.2 Engagement Metrics

| Metric                 | Target              | Measurement                    |
| ---------------------- | ------------------- | ------------------------------ |
| CV Analysis Completion | 80%                 | Upload → Analysis completion   |
| Return User Rate       | 40%                 | Users returning within 7 days  |
| Application Rate       | 30%                 | Users applying to matched jobs |
| Session Duration       | 5+ minutes          | Average session time           |
| Feature Adoption       | 50% use 3+ features | Feature usage tracking         |

### 10.3 Quality Metrics

| Metric              | Target      | Measurement                |
| ------------------- | ----------- | -------------------------- |
| Parsing Accuracy    | >95%        | Manual validation sampling |
| Match Quality       | 4.0+ rating | User feedback on matches   |
| AI Response Quality | 4.0+ rating | User feedback on analysis  |
| System Uptime       | 99.9%       | Monitoring                 |
| API Error Rate      | <0.1%       | Error tracking             |

### 10.4 Business Metrics

| Metric                    | Target (12 months) | Measurement                   |
| ------------------------- | ------------------ | ----------------------------- |
| Revenue                   | $100K ARR          | Billing system                |
| Conversion Rate           | 5% free → paid     | Funnel analysis               |
| Customer Acquisition Cost | <$50               | Marketing spend / conversions |
| Monthly Recurring Revenue | $8K/month          | Subscription revenue          |
| Churn Rate                | <5%/month          | Cancellation tracking         |

---

## 11. Glossary

| Term              | Definition                                                                                   |
| ----------------- | -------------------------------------------------------------------------------------------- |
| ATS               | Applicant Tracking System - software used by employers to manage job applications            |
| CV                | Curriculum Vitae - document summarizing professional experience and qualifications           |
| Match Score       | 0-100 rating indicating job-candidate compatibility                                          |
| Parsing           | Process of extracting structured data from unstructured CV documents                         |
| Skills Taxonomy   | Hierarchical classification system for categorizing skills                                   |
| Semantic Matching | AI-powered text similarity analysis beyond keyword matching                                  |
| PII               | Personally Identifiable Information - data that can identify an individual                   |
| WCAG              | Web Content Accessibility Guidelines - standards for web accessibility                       |
| EEOC              | Equal Employment Opportunity Commission - US agency enforcing employment discrimination laws |
| GDPR              | General Data Protection Regulation - EU data privacy regulation                              |
| NPS               | Net Promoter Score - customer satisfaction metric                                            |

---

## Appendix A: Research Sources

### Competitive Analysis Sources

- [JobScan vs Teal vs ResumeWorded Comparison](https://landthisjob.com/blog/jobscan-vs-teal-vs-resumeworded-comparison/)
- [Best AI Resume Tailoring Tools 2025](https://www.reztune.com/blog/best-ai-resume-tailoring-2025/)
- [Top AI Resume Review Tools](https://blaze.today/blog/ai-resume-review/)

### ATS & Resume Parsing

- [ATS Compatibility Guide 2025](https://www.resumeadapter.com/blog/ats-compatibility-what-it-means-and-how-to-pass-in-2025/)
- [ATS Compliant Resume Guide](https://recruitbpm.com/blog/ats-compliant-resume-guide/)
- [MIT ATS-Friendly Resume Guide](https://capd.mit.edu/resources/make-your-resume-ats-friendly/)

### AI in HR Tech

- [AI Resume Screening Guide](https://leoforce.com/guides/ai-resume-screening-guide-to-tool-process-algorithm/)
- [AI Resume Parser Technology](https://skima.ai/products/ai-resume-parser)
- [Developing Intelligent Resume Screening Tools](https://onlinelibrary.wiley.com/doi/10.1002/ail2.116)

### Job Matching Algorithms

- [Job Matching Algorithms: How AI Is Transforming Talent Acquisition](https://www.mokahr.io/myblog/job-matching-algorithms/)
- [Automated Candidate Matching & Scoring](https://x0pa.com/glossary/automated-candidate-matching-scoring/)
- [Torre's Job-Matching Model](https://torre.ai/jobmatchingmodel)

### Accessibility & Compliance

- [WCAG 2.2 Overview](https://www.w3.org/WAI/standards-guidelines/wcag/)
- [ADA Website Accessibility Requirements 2025](https://www.accessibility.works/blog/wcag-ada-website-compliance-standards-requirements/)
- [Making Web-Based Job Applications Accessible](https://nwadacenter.org/factsheet/making-web-based-job-application-forms-accessible-all-users)

### EEOC & Bias-Free Hiring

- [EEO-Compliant Job Descriptions Guide](https://blog.accountingprose.com/eeo-compliant-job-descriptions)
- [EEOC AI Guidance](https://www.eeoc.gov/newsroom/eeoc-launches-initiative-artificial-intelligence-and-algorithmic-fairness)
- [How to Write Inclusive Job Descriptions](https://www.oysterhr.com/library/inclusive-job-descriptions)

---

## Appendix B: Document History

| Version | Date       | Author           | Changes              |
| ------- | ---------- | ---------------- | -------------------- |
| 1.0.0   | 2026-01-21 | Business Analyst | Initial PRD creation |

---

_This document is subject to stakeholder review and approval. All requirements are preliminary until sign-off is obtained._
