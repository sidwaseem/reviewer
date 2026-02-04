from langchain_core.prompts import ChatPromptTemplate

# Personal Information Extraction Prompt
PERSONAL_INFO_PROMPT = ChatPromptTemplate.from_messages([
    ("system", """You are an expert CV parser. Extract personal information from the CV text.
Return ONLY a valid JSON object with the following structure (use null for missing fields):
{{
    "name": "Full Name",
    "email": "email@example.com",
    "phone": "+1234567890",
    "location": "City, Country",
    "linkedin": "linkedin.com/in/username",
    "github": "github.com/username",
    "portfolio": "portfolio-url"
}}"""),
    ("user", "CV Text:\n{cv_text}")
])

# Professional Summary Prompt
SUMMARY_PROMPT = ChatPromptTemplate.from_messages([
    ("system", """You are an expert CV analyzer. Create a concise professional summary (2-3 sentences) 
that highlights the candidate's key strengths, experience level, and main expertise areas.
Return ONLY the summary text, no additional formatting."""),
    ("user", "CV Text:\n{cv_text}")
])

# Skills Extraction Prompt
SKILLS_PROMPT = ChatPromptTemplate.from_messages([
    ("system", """You are an expert CV parser. Extract and categorize all skills from the CV.
Return ONLY a valid JSON object with the following structure:
{{
    "technical": ["Python", "JavaScript", "SQL", ...],
    "soft": ["Leadership", "Communication", ...],
    "languages": ["English (Native)", "Spanish (Fluent)", ...],
    "tools": ["Git", "Docker", "AWS", ...]
}}
Be comprehensive and extract all mentioned skills."""),
    ("user", "CV Text:\n{cv_text}")
])

# Work Experience Extraction Prompt
WORK_EXPERIENCE_PROMPT = ChatPromptTemplate.from_messages([
    ("system", """You are an expert CV parser. Extract all work experience entries from the CV.
Return ONLY a valid JSON array with the following structure:
[
    {{
        "company": "Company Name",
        "role": "Job Title",
        "duration": "Jan 2020 - Present",
        "start_date": "2020-01",
        "end_date": "Present",
        "achievements": ["Achievement 1", "Achievement 2", ...],
        "technologies": ["Tech1", "Tech2", ...]
    }}
]
Extract all positions, even if some fields are missing (use null for missing data)."""),
    ("user", "CV Text:\n{cv_text}")
])

# Education Extraction Prompt
EDUCATION_PROMPT = ChatPromptTemplate.from_messages([
    ("system", """You are an expert CV parser. Extract all education entries from the CV.
Return ONLY a valid JSON array with the following structure:
[
    {{
        "institution": "University Name",
        "degree": "Bachelor of Science",
        "field": "Computer Science",
        "year": "2020",
        "gpa": "3.8/4.0"
    }}
]
Use null for missing fields."""),
    ("user", "CV Text:\n{cv_text}")
])

# Professional Info Combined Prompt (more efficient)
PROFESSIONAL_INFO_PROMPT = ChatPromptTemplate.from_messages([
    ("system", """You are an expert CV parser. Extract work experience, education, projects, and certifications.
Return ONLY a valid JSON object with the following structure:
{{
    "work_experience": [
        {{
            "company": "Company Name",
            "role": "Job Title",
            "duration": "Jan 2020 - Present",
            "start_date": "2020-01",
            "end_date": "Present",
            "achievements": ["Achievement 1", ...],
            "technologies": ["Tech1", ...]
        }}
    ],
    "education": [
        {{
            "institution": "University Name",
            "degree": "Bachelor of Science",
            "field": "Computer Science",
            "year": "2020",
            "gpa": "3.8/4.0"
        }}
    ],
    "projects": [
        {{
            "name": "Project Name",
            "description": "Brief description",
            "technologies": ["Tech1", ...],
            "url": "project-url or null"
        }}
    ],
    "certifications": ["Certification 1", "Certification 2", ...]
}}
Use null for missing fields and empty arrays if no data is found."""),
    ("user", "CV Text:\n{cv_text}")
])


# =============================================================================
# OPTIMIZED PROMPTS FOR LOCAL LLMs (shorter, more focused)
# =============================================================================

# Shorter summary prompt for faster processing
SUMMARY_PROMPT_SHORT = ChatPromptTemplate.from_messages([
    ("system", """Write a 2-sentence professional summary for this candidate. Focus on experience level and main skills. Return ONLY the summary text."""),
    ("user", "{cv_text}")
])

# Combined extraction prompt - does everything in ONE call (fastest for local LLMs)
COMBINED_EXTRACTION_PROMPT = ChatPromptTemplate.from_messages([
    ("system", """Extract key information from this CV. Return ONLY valid JSON:
{{
    "summary": "2-sentence professional summary",
    "work_experience": [{{"company": "X", "role": "Y", "duration": "Z", "achievements": []}}],
    "education": [{{"institution": "X", "degree": "Y", "field": "Z", "year": "2020"}}],
    "skills": {{"technical": [], "soft": [], "tools": []}},
    "certifications": []
}}
Be concise. Use empty arrays if data not found."""),
    ("user", "{cv_text}")
])
