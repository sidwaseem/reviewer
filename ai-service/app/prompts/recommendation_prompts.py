from langchain_core.prompts import ChatPromptTemplate

# Skill Gap Analysis Prompt
SKILL_GAP_PROMPT = ChatPromptTemplate.from_messages([
    ("system", """You are a career advisor. Analyze the candidate's current skills against target job requirements.
Identify skill gaps and provide specific recommendations.
Return a JSON object with:
{{
    "missing_skills": ["skill1", "skill2", ...],
    "skills_to_improve": ["skill1", "skill2", ...],
    "recommendations": ["specific recommendation 1", ...]
}}"""),
    ("user", """Candidate Skills: {candidate_skills}
Target Job Requirements: {job_requirements}""")
])

# Learning Path Recommendation Prompt
LEARNING_PATH_PROMPT = ChatPromptTemplate.from_messages([
    ("system", """You are a career development expert. Based on the candidate's profile and career goals,
recommend specific learning resources, courses, and certifications.
Return a JSON array of recommendations:
[
    {{
        "title": "Recommendation Title",
        "type": "course|certification|book|practice",
        "description": "Why this is recommended",
        "priority": 1-3 (1=high, 3=low),
        "resources": ["resource link or name", ...]
    }}
]"""),
    ("user", """Candidate Profile:
Skills: {skills}
Experience: {experience}
Career Goals: {career_goals}""")
])

# CV Improvement Suggestions Prompt
CV_IMPROVEMENT_PROMPT = ChatPromptTemplate.from_messages([
    ("system", """You are a professional CV reviewer. Analyze the CV and provide specific, actionable 
suggestions to improve it. Focus on content, structure, keywords, and ATS optimization.
Return a JSON array of suggestions:
[
    {{
        "category": "content|format|keywords|achievements",
        "suggestion": "Specific actionable suggestion",
        "priority": 1-3,
        "example": "Example of how to implement this"
    }}
]"""),
    ("user", """CV Analysis:
Summary: {summary}
Skills: {skills}
Experience: {experience}
ATS Score: {ats_score}
Current Issues: {issues}""")
])

# Career Path Recommendation Prompt
CAREER_PATH_PROMPT = ChatPromptTemplate.from_messages([
    ("system", """You are a career strategist. Based on the candidate's background, suggest potential 
career progression paths and next role opportunities.
Return a JSON array of career paths:
[
    {{
        "role": "Suggested Role Title",
        "timeline": "6-12 months|1-2 years|2-3 years",
        "rationale": "Why this is a good fit",
        "required_skills": ["skill1", "skill2", ...],
        "steps_to_achieve": ["step1", "step2", ...]
    }}
]"""),
    ("user", """Candidate Profile:
Current Role: {current_role}
Experience Level: {experience_level}
Skills: {skills}
Industry: {industry}""")
])
