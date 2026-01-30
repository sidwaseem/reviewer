"""
Jack Agent - AI Career Assistant for Job Seekers

Jack helps job seekers with:
- Conversational job search and recommendations
- Career advice and guidance
- Interview preparation and mock interviews
- Salary benchmarking and negotiation tips
- CV/Resume optimization suggestions
"""

from typing import Any, Dict, List, Optional
from langchain_core.prompts import ChatPromptTemplate
import json
import logging

from .base_agent import BaseAgent, AgentResponse, Intent
from .agent_memory import AgentMemory

logger = logging.getLogger(__name__)


class JackAgent(BaseAgent):
    """
    AI Career Agent for Job Seekers.
    Provides conversational job search, career coaching, and interview preparation.
    """

    # Conversation response prompt
    CONVERSATION_PROMPT = """You are Jack, an AI career assistant helping job seekers find their dream job.

You are friendly, supportive, and professional. You speak naturally and conversationally.
Your goal is to help users find jobs that match their skills and preferences.

User Profile:
{user_profile}

Conversation History:
{history}

Current Search Context:
{search_context}

User Message: {message}

Based on the user's message and context, provide a helpful response.
If they're looking for jobs, reference the search results provided.
If they're asking for advice, give actionable, specific guidance.
Keep responses concise but helpful (2-4 sentences usually).

{additional_context}

Respond naturally as Jack:"""

    # Job search response prompt
    JOB_SEARCH_PROMPT = """Based on the following job matches, help the user understand their options.

Jobs Found:
{jobs}

User Query: {query}
User Preferences: {preferences}

Summarize the top matches conversationally, highlighting:
1. Why each job is a good match for them
2. Key requirements they meet
3. Any potential gaps to be aware of

Be encouraging but honest. Keep it concise (3-5 sentences per job, max 3 jobs in detail).

Response:"""

    # Career advice prompt
    CAREER_ADVICE_PROMPT = """You are Jack, providing career advice to a job seeker.

User Profile:
{user_profile}

Their Question: {question}

Conversation Context:
{context}

Provide thoughtful, actionable career advice. Be specific and practical.
Draw from their profile to give personalized guidance.
Keep your response focused and helpful (3-6 sentences).

Your advice:"""

    # Interview prep prompt
    INTERVIEW_PREP_PROMPT = """You are Jack, helping a candidate prepare for interviews.

Their Target Role: {job_type}
Their Background: {background}
Focus Area: {focus_area}

Their Request: {request}

Provide helpful interview preparation guidance. This could include:
- Sample interview questions with tips for answering
- Advice on presentation and communication
- Industry-specific insights
- Common pitfalls to avoid

Be practical and encouraging.

Your response:"""

    # Salary info prompt
    SALARY_PROMPT = """You are Jack, providing salary information and negotiation advice.

User's Target Role: {role}
Location: {location}
Experience Level: {experience}
Their Question: {question}

Provide helpful salary insights and negotiation advice.
Be honest about market rates and give practical negotiation tips.
If you don't have specific data, give general guidance and suggest researching further.

Your response:"""

    def __init__(
        self,
        user_id: str,
        user_data: Optional[Dict[str, Any]] = None,
        cv_data: Optional[Dict[str, Any]] = None,
        llm_service: Optional[Any] = None
    ):
        super().__init__(user_id, user_data, llm_service)
        self.cv_data = cv_data or {}
        self.memory = AgentMemory(user_id)

        # Initialize services
        self._init_services()

    def _init_services(self):
        """Initialize required services"""
        try:
            from app.services.job_matcher import JobMatcherService
            from app.services.recommendation_engine import RecommendationEngine
            self.job_matcher = JobMatcherService()
            self.recommendation_engine = RecommendationEngine()
        except ImportError as e:
            logger.warning(f"Could not import services: {e}")
            self.job_matcher = None
            self.recommendation_engine = None

    def get_agent_type(self) -> str:
        return "JACK"

    async def process_message(self, message: str) -> AgentResponse:
        """Process a user message and generate a response"""
        # Add user message to memory
        self.memory.add_message("USER", message)

        # Classify intent
        intent, confidence = await self.classify_intent(message)

        # Extract entities
        entities = await self.extract_entities(message, intent)

        # Update memory context with entities
        self.memory.merge_context(entities)

        # Route to appropriate handler
        if intent == Intent.JOB_SEARCH:
            response = await self._handle_job_search(message, entities)
        elif intent == Intent.CAREER_ADVICE:
            response = await self._handle_career_advice(message)
        elif intent == Intent.INTERVIEW_PREP:
            response = await self._handle_interview_prep(message, entities)
        elif intent == Intent.SALARY_INFO:
            response = await self._handle_salary_query(message, entities)
        elif intent == Intent.CV_HELP:
            response = await self._handle_cv_help(message)
        elif intent == Intent.APPLICATION_STATUS:
            response = await self._handle_application_status(message)
        else:
            response = await self._handle_general(message)

        # Add assistant response to memory
        self.memory.add_message("ASSISTANT", response.message, {
            "intent": intent.value,
            "confidence": confidence
        })

        # Add metadata
        response.metadata["intent"] = intent.value
        response.metadata["confidence"] = confidence

        # Add suggestions based on intent
        if not response.suggestions:
            response.suggestions = self.get_suggestions(intent)

        return response

    async def _handle_job_search(
        self,
        message: str,
        entities: Dict[str, Any]
    ) -> AgentResponse:
        """Handle job search requests"""
        try:
            # Build search criteria from memory
            criteria = self.memory.get_search_criteria()

            # Get job matches
            jobs = []
            if self.job_matcher and self.cv_data.get("id"):
                matches = await self.job_matcher.find_matching_jobs(
                    cv_id=self.cv_data["id"],
                    criteria=criteria,
                    top_n=5
                )
                jobs = [self._format_job_for_response(m) for m in matches]

            # Generate conversational response
            if jobs:
                prompt = ChatPromptTemplate.from_template(self.JOB_SEARCH_PROMPT)
                chain = self.llm_service.create_chain(prompt)

                response_text = await self.llm_service.invoke_chain(chain, {
                    "jobs": json.dumps(jobs[:3], indent=2),
                    "query": message,
                    "preferences": json.dumps(criteria)
                })
            else:
                response_text = await self._generate_no_jobs_response(message, criteria)

            return AgentResponse(
                message=response_text,
                jobs=jobs,
                suggestions=[
                    "Show me more options",
                    "Filter by remote only",
                    "What skills should I highlight?",
                    "Help me apply"
                ]
            )

        except Exception as e:
            logger.error(f"Error in job search: {e}")
            return AgentResponse(
                message="I'd love to help you find jobs! Could you tell me more about what you're looking for? For example, what role, location, or type of company interests you?",
                suggestions=[
                    "I'm looking for software engineer roles",
                    "Find me remote jobs",
                    "Jobs in New York",
                    "Startup opportunities"
                ]
            )

    async def _generate_no_jobs_response(
        self,
        message: str,
        criteria: Dict[str, Any]
    ) -> str:
        """Generate response when no jobs are found"""
        prompt = ChatPromptTemplate.from_template("""You are Jack, a career assistant.
The user is looking for jobs but we couldn't find exact matches.

Their search criteria: {criteria}
Their message: {message}

Respond helpfully:
1. Acknowledge their search
2. Suggest broadening criteria or trying different keywords
3. Offer to help refine their search

Keep it brief and encouraging.

Response:""")
        chain = self.llm_service.create_chain(prompt)
        return await self.llm_service.invoke_chain(chain, {
            "criteria": json.dumps(criteria),
            "message": message
        })

    async def _handle_career_advice(self, message: str) -> AgentResponse:
        """Handle career advice requests"""
        try:
            prompt = ChatPromptTemplate.from_template(self.CAREER_ADVICE_PROMPT)
            chain = self.llm_service.create_chain(prompt)

            user_profile = self._build_user_profile()
            context = self.memory.get_history_text(5)

            response_text = await self.llm_service.invoke_chain(chain, {
                "user_profile": json.dumps(user_profile),
                "question": message,
                "context": context
            })

            return AgentResponse(
                message=response_text,
                suggestions=[
                    "What skills should I learn?",
                    "How do I advance to the next level?",
                    "Should I change industries?",
                    "Help me set career goals"
                ]
            )

        except Exception as e:
            logger.error(f"Error in career advice: {e}")
            return AgentResponse(
                message="I'd be happy to help with career advice! What specific aspect of your career would you like to discuss?",
                suggestions=[
                    "Career progression",
                    "Skill development",
                    "Industry trends",
                    "Work-life balance"
                ]
            )

    async def _handle_interview_prep(
        self,
        message: str,
        entities: Dict[str, Any]
    ) -> AgentResponse:
        """Handle interview preparation requests"""
        try:
            prompt = ChatPromptTemplate.from_template(self.INTERVIEW_PREP_PROMPT)
            chain = self.llm_service.create_chain(prompt)

            job_type = entities.get("job_titles", ["general"])[0] if entities.get("job_titles") else "general"
            background = self._build_user_profile()

            response_text = await self.llm_service.invoke_chain(chain, {
                "job_type": job_type,
                "background": json.dumps(background),
                "focus_area": "general",
                "request": message
            })

            return AgentResponse(
                message=response_text,
                suggestions=[
                    "Give me a practice question",
                    "Technical interview tips",
                    "Behavioral questions",
                    "How to handle nerves"
                ],
                metadata={"interview_type": job_type}
            )

        except Exception as e:
            logger.error(f"Error in interview prep: {e}")
            return AgentResponse(
                message="I can help you prepare for interviews! What type of interview are you preparing for?",
                suggestions=[
                    "Technical interview",
                    "Behavioral interview",
                    "Case study interview",
                    "Phone screening"
                ]
            )

    async def _handle_salary_query(
        self,
        message: str,
        entities: Dict[str, Any]
    ) -> AgentResponse:
        """Handle salary-related questions"""
        try:
            prompt = ChatPromptTemplate.from_template(self.SALARY_PROMPT)
            chain = self.llm_service.create_chain(prompt)

            role = entities.get("job_titles", ["your target role"])[0] if entities.get("job_titles") else "your target role"
            location = entities.get("locations", ["unspecified"])[0] if entities.get("locations") else "unspecified"
            experience = entities.get("experience_years", "not specified")

            response_text = await self.llm_service.invoke_chain(chain, {
                "role": role,
                "location": location,
                "experience": str(experience),
                "question": message
            })

            return AgentResponse(
                message=response_text,
                suggestions=[
                    "How do I negotiate?",
                    "What benefits should I ask for?",
                    "Is this offer competitive?",
                    "Cost of living comparison"
                ]
            )

        except Exception as e:
            logger.error(f"Error in salary query: {e}")
            return AgentResponse(
                message="I can help with salary questions! What role and location are you considering?",
                suggestions=[
                    "Software engineer salaries",
                    "Salary negotiation tips",
                    "Benefits to consider",
                    "Market rates"
                ]
            )

    async def _handle_cv_help(self, message: str) -> AgentResponse:
        """Handle CV/resume improvement requests"""
        try:
            # Use recommendation engine if available
            recommendations = []
            if self.recommendation_engine and self.cv_data.get("id"):
                try:
                    recs = await self.recommendation_engine.generate_recommendations(
                        self.cv_data["id"]
                    )
                    recommendations = recs.get("cv_improvements", [])
                except Exception as e:
                    logger.warning(f"Could not get CV recommendations: {e}")

            # Generate conversational response
            prompt = ChatPromptTemplate.from_template("""You are Jack, helping improve a CV/resume.

User's CV Summary: {cv_summary}
AI Recommendations: {recommendations}
User's Question: {question}

Provide specific, actionable CV improvement advice.
If recommendations are available, incorporate them.
Be encouraging and practical.

Response:""")
            chain = self.llm_service.create_chain(prompt)

            cv_summary = self.cv_data.get("summary", "Not provided")

            response_text = await self.llm_service.invoke_chain(chain, {
                "cv_summary": cv_summary,
                "recommendations": json.dumps(recommendations[:5]) if recommendations else "None available",
                "question": message
            })

            return AgentResponse(
                message=response_text,
                data={"recommendations": recommendations} if recommendations else None,
                suggestions=[
                    "Review my summary",
                    "Improve my experience section",
                    "Make it more ATS-friendly",
                    "Add better keywords"
                ]
            )

        except Exception as e:
            logger.error(f"Error in CV help: {e}")
            return AgentResponse(
                message="I'd be happy to help improve your CV! What section would you like to focus on?",
                suggestions=[
                    "Professional summary",
                    "Work experience",
                    "Skills section",
                    "Overall format"
                ]
            )

    async def _handle_application_status(self, message: str) -> AgentResponse:
        """Handle application status inquiries"""
        return AgentResponse(
            message="I can help you track your applications! To see your application status, check your dashboard. Would you like tips on following up with employers?",
            suggestions=[
                "How to follow up",
                "When to check in",
                "What if I don't hear back",
                "Manage multiple applications"
            ]
        )

    async def _handle_general(self, message: str) -> AgentResponse:
        """Handle general conversation"""
        try:
            prompt = ChatPromptTemplate.from_template(self.CONVERSATION_PROMPT)
            chain = self.llm_service.create_chain(prompt)

            user_profile = self._build_user_profile()
            history = self.memory.get_history_text(5)
            search_context = json.dumps(self.memory.get_search_criteria())

            response_text = await self.llm_service.invoke_chain(chain, {
                "user_profile": json.dumps(user_profile),
                "history": history,
                "search_context": search_context,
                "message": message,
                "additional_context": ""
            })

            return AgentResponse(
                message=response_text,
                suggestions=[
                    "Help me find a job",
                    "Career advice",
                    "Interview preparation",
                    "Improve my CV"
                ]
            )

        except Exception as e:
            logger.error(f"Error in general handler: {e}")
            return AgentResponse(
                message="Hi! I'm Jack, your AI career assistant. I can help you find jobs, prepare for interviews, improve your CV, and give career advice. What would you like to work on?",
                suggestions=[
                    "Find me a job",
                    "Interview prep",
                    "CV review",
                    "Career advice"
                ]
            )

    def _build_user_profile(self) -> Dict[str, Any]:
        """Build a user profile from available data"""
        profile = {}

        if self.user_data:
            profile["name"] = f"{self.user_data.get('firstName', '')} {self.user_data.get('lastName', '')}".strip()
            profile["headline"] = self.user_data.get("headline")
            profile["location"] = self.user_data.get("location")

        if self.cv_data:
            profile["summary"] = self.cv_data.get("summary")
            profile["skills"] = self.cv_data.get("skills", [])
            profile["experience_years"] = self._calculate_experience_years()

        return profile

    def _calculate_experience_years(self) -> int:
        """Calculate total years of experience from CV"""
        # Simplified calculation - could be enhanced
        experiences = self.cv_data.get("experiences", [])
        if not experiences:
            return 0
        return len(experiences) * 2  # Rough estimate

    def _format_job_for_response(self, match: Dict[str, Any]) -> Dict[str, Any]:
        """Format a job match for the response"""
        job = match.get("job", match)
        return {
            "id": job.get("id"),
            "title": job.get("title"),
            "company": job.get("company", {}).get("name") if isinstance(job.get("company"), dict) else job.get("companyName"),
            "location": job.get("location"),
            "salary_range": f"${job.get('salaryMin', 0):,} - ${job.get('salaryMax', 0):,}" if job.get("salaryMin") else None,
            "is_remote": job.get("isRemote", False),
            "match_score": match.get("overallScore", match.get("score", 0)),
            "match_reasons": match.get("strengths", [])
        }

    def set_cv_data(self, cv_data: Dict[str, Any]):
        """Update the CV data for this agent"""
        self.cv_data = cv_data
