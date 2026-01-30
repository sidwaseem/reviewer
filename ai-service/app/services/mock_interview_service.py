"""
Mock Interview Service - AI-powered mock interview sessions.
Conducts interviews, provides feedback, and scores responses.
"""

from datetime import datetime
from typing import Any, Dict, List, Optional, Tuple
from langchain_core.prompts import ChatPromptTemplate
from dataclasses import dataclass, field
import json
import logging
import uuid

from app.db import get_db_session
from app.db.models import MockInterview
from app.services.langchain_service import langchain_service

logger = logging.getLogger(__name__)


@dataclass
class InterviewQuestion:
    """A single interview question"""
    id: str
    question: str
    category: str  # technical, behavioral, situational
    difficulty: str
    expected_topics: List[str] = field(default_factory=list)
    time_limit_seconds: int = 180


@dataclass
class InterviewFeedback:
    """Feedback for an interview answer"""
    score: float  # 0-100
    strengths: List[str]
    improvements: List[str]
    sample_answer: Optional[str] = None
    detailed_feedback: str = ""


@dataclass
class InterviewSession:
    """An active interview session"""
    id: str
    user_id: str
    job_type: str
    difficulty: str
    interview_type: str
    questions: List[InterviewQuestion]
    current_question_index: int = 0
    answers: List[Dict[str, Any]] = field(default_factory=list)
    status: str = "IN_PROGRESS"
    started_at: datetime = field(default_factory=datetime.utcnow)


class MockInterviewService:
    """
    Service for conducting AI-powered mock interviews.
    Generates questions, evaluates answers, and provides detailed feedback.
    """

    # Question generation prompt
    QUESTION_GENERATION_PROMPT = """Generate {count} interview questions for a {job_type} position.

Interview Type: {interview_type}
Difficulty Level: {difficulty}
Focus Areas: {focus_areas}

For each question, provide:
1. The question text
2. Category (technical/behavioral/situational)
3. Key topics the answer should cover

Format as JSON array:
[
  {{
    "question": "...",
    "category": "...",
    "expected_topics": ["topic1", "topic2"]
  }}
]

Generate diverse, realistic interview questions:"""

    # Answer evaluation prompt
    ANSWER_EVALUATION_PROMPT = """You are an expert interview coach evaluating a candidate's response.

Job Type: {job_type}
Question: {question}
Question Category: {category}
Expected Topics: {expected_topics}

Candidate's Answer:
{answer}

Evaluate the answer and provide:
1. Score (0-100)
2. List of strengths (what they did well)
3. List of areas for improvement
4. A brief sample of what an excellent answer would include
5. Detailed feedback paragraph

Be constructive, specific, and encouraging while being honest about areas for improvement.

Respond in JSON format:
{{
  "score": <number>,
  "strengths": ["..."],
  "improvements": ["..."],
  "sample_answer_excerpt": "...",
  "detailed_feedback": "..."
}}"""

    # Overall interview feedback prompt
    OVERALL_FEEDBACK_PROMPT = """Provide overall interview feedback based on these results.

Job Type: {job_type}
Interview Type: {interview_type}
Difficulty: {difficulty}

Question-by-Question Results:
{question_results}

Overall Scores:
- Average Score: {average_score}
- Technical Score: {technical_score}
- Communication Score: {communication_score}

Provide comprehensive feedback including:
1. Overall assessment
2. Top 3 strengths demonstrated
3. Top 3 areas for improvement
4. Specific advice for their next interview
5. Resources or topics to study

Be encouraging but honest. Help them improve.

Feedback:"""

    # Question banks by category
    BEHAVIORAL_QUESTIONS = [
        "Tell me about a time you faced a significant challenge at work and how you overcame it.",
        "Describe a situation where you had to work with a difficult team member.",
        "Give an example of when you had to make a decision with incomplete information.",
        "Tell me about a time you failed and what you learned from it.",
        "Describe a situation where you had to influence others without authority.",
        "Tell me about your greatest professional achievement.",
        "Describe a time when you had to adapt to a significant change.",
        "Give an example of when you went above and beyond for a customer or colleague.",
    ]

    TECHNICAL_QUESTION_TEMPLATES = {
        "software_engineer": [
            "Explain the difference between REST and GraphQL APIs.",
            "How would you design a scalable caching system?",
            "Walk me through how you would debug a performance issue.",
            "Explain the concept of microservices and when to use them.",
            "How do you ensure code quality in your projects?",
        ],
        "data_scientist": [
            "Explain the bias-variance tradeoff.",
            "How would you handle imbalanced datasets?",
            "Walk me through your approach to feature engineering.",
            "Explain the difference between supervised and unsupervised learning.",
            "How do you validate your machine learning models?",
        ],
        "product_manager": [
            "How do you prioritize features for a product roadmap?",
            "Walk me through how you would launch a new product.",
            "How do you measure product success?",
            "Describe your approach to user research.",
            "How do you work with engineering teams?",
        ],
        "default": [
            "Walk me through your problem-solving process.",
            "How do you stay updated with industry trends?",
            "Describe your approach to learning new skills.",
            "How do you handle competing priorities?",
            "What tools and technologies are you most proficient with?",
        ]
    }

    def __init__(self):
        self.llm_service = langchain_service
        self.active_sessions: Dict[str, InterviewSession] = {}

    async def start_interview(
        self,
        user_id: str,
        job_type: str,
        difficulty: str = "MEDIUM",
        interview_type: str = "GENERAL",
        focus_areas: Optional[List[str]] = None,
        num_questions: int = 5
    ) -> InterviewSession:
        """Start a new mock interview session"""
        try:
            # Generate questions
            questions = await self._generate_questions(
                job_type=job_type,
                difficulty=difficulty,
                interview_type=interview_type,
                focus_areas=focus_areas or [],
                count=num_questions
            )

            # Create session
            session_id = str(uuid.uuid4())[:25]
            session = InterviewSession(
                id=session_id,
                user_id=user_id,
                job_type=job_type,
                difficulty=difficulty,
                interview_type=interview_type,
                questions=questions
            )

            self.active_sessions[session_id] = session

            # Save to database
            await self._save_interview_to_db(session)

            logger.info(f"Started interview session {session_id} for user {user_id}")
            return session

        except Exception as e:
            logger.error(f"Error starting interview: {e}")
            raise

    async def get_current_question(
        self,
        session_id: str
    ) -> Optional[InterviewQuestion]:
        """Get the current question for a session"""
        session = self.active_sessions.get(session_id)
        if not session:
            return None

        if session.current_question_index >= len(session.questions):
            return None

        return session.questions[session.current_question_index]

    async def submit_answer(
        self,
        session_id: str,
        answer: str
    ) -> Tuple[InterviewFeedback, Optional[InterviewQuestion]]:
        """
        Submit an answer and get feedback.
        Returns feedback and the next question (if any).
        """
        session = self.active_sessions.get(session_id)
        if not session:
            raise ValueError("Session not found")

        if session.status != "IN_PROGRESS":
            raise ValueError("Interview is not in progress")

        current_question = session.questions[session.current_question_index]

        # Evaluate answer
        feedback = await self._evaluate_answer(
            question=current_question,
            answer=answer,
            job_type=session.job_type
        )

        # Store answer and feedback
        session.answers.append({
            "question_id": current_question.id,
            "question": current_question.question,
            "category": current_question.category,
            "answer": answer,
            "score": feedback.score,
            "feedback": feedback.detailed_feedback,
            "strengths": feedback.strengths,
            "improvements": feedback.improvements,
            "answered_at": datetime.utcnow().isoformat()
        })

        # Move to next question
        session.current_question_index += 1

        # Check if interview is complete
        next_question = None
        if session.current_question_index >= len(session.questions):
            session.status = "COMPLETED"
            await self._complete_interview(session)
        else:
            next_question = session.questions[session.current_question_index]

        # Update database
        await self._update_interview_in_db(session)

        return feedback, next_question

    async def get_interview_results(
        self,
        session_id: str
    ) -> Dict[str, Any]:
        """Get complete results for a finished interview"""
        session = self.active_sessions.get(session_id)
        if not session:
            # Try to load from database
            session = await self._load_interview_from_db(session_id)
            if not session:
                raise ValueError("Session not found")

        # Calculate scores
        scores = self._calculate_scores(session)

        # Generate overall feedback
        overall_feedback = await self._generate_overall_feedback(session, scores)

        return {
            "session_id": session.id,
            "job_type": session.job_type,
            "interview_type": session.interview_type,
            "difficulty": session.difficulty,
            "status": session.status,
            "questions_count": len(session.questions),
            "answers": session.answers,
            "scores": scores,
            "overall_feedback": overall_feedback,
            "started_at": session.started_at.isoformat(),
            "completed_at": datetime.utcnow().isoformat() if session.status == "COMPLETED" else None
        }

    async def _generate_questions(
        self,
        job_type: str,
        difficulty: str,
        interview_type: str,
        focus_areas: List[str],
        count: int
    ) -> List[InterviewQuestion]:
        """Generate interview questions using LLM"""
        try:
            prompt = ChatPromptTemplate.from_template(self.QUESTION_GENERATION_PROMPT)
            chain = self.llm_service.create_chain(prompt)

            result = await self.llm_service.invoke_chain(chain, {
                "count": count,
                "job_type": job_type,
                "interview_type": interview_type,
                "difficulty": difficulty,
                "focus_areas": ", ".join(focus_areas) if focus_areas else "general"
            })

            # Parse JSON response
            result_clean = result.strip()
            if "```" in result_clean:
                result_clean = result_clean.split("```")[1]
                if result_clean.startswith("json"):
                    result_clean = result_clean[4:]

            questions_data = json.loads(result_clean)

            questions = []
            for i, q in enumerate(questions_data[:count]):
                questions.append(InterviewQuestion(
                    id=f"q_{i+1}",
                    question=q.get("question", ""),
                    category=q.get("category", "general"),
                    difficulty=difficulty,
                    expected_topics=q.get("expected_topics", [])
                ))

            return questions

        except Exception as e:
            logger.warning(f"Error generating questions with LLM, using fallback: {e}")
            return self._get_fallback_questions(job_type, interview_type, count)

    def _get_fallback_questions(
        self,
        job_type: str,
        interview_type: str,
        count: int
    ) -> List[InterviewQuestion]:
        """Get fallback questions from predefined banks"""
        questions = []

        # Mix behavioral and technical questions
        behavioral = self.BEHAVIORAL_QUESTIONS[:count//2 + 1]
        technical = self.TECHNICAL_QUESTION_TEMPLATES.get(
            job_type.lower().replace(" ", "_"),
            self.TECHNICAL_QUESTION_TEMPLATES["default"]
        )[:count//2 + 1]

        for i, q in enumerate(behavioral + technical):
            if len(questions) >= count:
                break
            questions.append(InterviewQuestion(
                id=f"q_{i+1}",
                question=q,
                category="behavioral" if q in behavioral else "technical",
                difficulty="MEDIUM",
                expected_topics=[]
            ))

        return questions[:count]

    async def _evaluate_answer(
        self,
        question: InterviewQuestion,
        answer: str,
        job_type: str
    ) -> InterviewFeedback:
        """Evaluate an answer using LLM"""
        try:
            prompt = ChatPromptTemplate.from_template(self.ANSWER_EVALUATION_PROMPT)
            chain = self.llm_service.create_chain(prompt)

            result = await self.llm_service.invoke_chain(chain, {
                "job_type": job_type,
                "question": question.question,
                "category": question.category,
                "expected_topics": ", ".join(question.expected_topics) if question.expected_topics else "relevant points",
                "answer": answer
            })

            # Parse JSON response
            result_clean = result.strip()
            if "```" in result_clean:
                result_clean = result_clean.split("```")[1]
                if result_clean.startswith("json"):
                    result_clean = result_clean[4:]

            feedback_data = json.loads(result_clean)

            return InterviewFeedback(
                score=float(feedback_data.get("score", 70)),
                strengths=feedback_data.get("strengths", []),
                improvements=feedback_data.get("improvements", []),
                sample_answer=feedback_data.get("sample_answer_excerpt"),
                detailed_feedback=feedback_data.get("detailed_feedback", "")
            )

        except Exception as e:
            logger.warning(f"Error evaluating answer with LLM: {e}")
            return self._get_fallback_feedback(answer)

    def _get_fallback_feedback(self, answer: str) -> InterviewFeedback:
        """Generate basic feedback without LLM"""
        word_count = len(answer.split())

        if word_count < 20:
            score = 40
            strengths = ["Concise response"]
            improvements = ["Provide more detail and examples", "Elaborate on your experience"]
        elif word_count < 50:
            score = 60
            strengths = ["Reasonable length", "Addressed the question"]
            improvements = ["Add specific examples", "Quantify your achievements"]
        else:
            score = 75
            strengths = ["Comprehensive response", "Good level of detail"]
            improvements = ["Ensure relevance to the question", "Structure with STAR method"]

        return InterviewFeedback(
            score=score,
            strengths=strengths,
            improvements=improvements,
            detailed_feedback="Thank you for your response. Consider using the STAR method (Situation, Task, Action, Result) for behavioral questions."
        )

    def _calculate_scores(self, session: InterviewSession) -> Dict[str, float]:
        """Calculate various score metrics"""
        if not session.answers:
            return {"overall": 0, "technical": 0, "communication": 0, "problem_solving": 0}

        scores = [a.get("score", 0) for a in session.answers]
        overall = sum(scores) / len(scores)

        # Category-specific scores
        technical_scores = [a.get("score", 0) for a in session.answers if a.get("category") == "technical"]
        behavioral_scores = [a.get("score", 0) for a in session.answers if a.get("category") == "behavioral"]

        return {
            "overall": round(overall, 1),
            "technical": round(sum(technical_scores) / len(technical_scores), 1) if technical_scores else overall,
            "communication": round(overall * 0.9, 1),  # Simplified
            "problem_solving": round(sum(behavioral_scores) / len(behavioral_scores), 1) if behavioral_scores else overall
        }

    async def _generate_overall_feedback(
        self,
        session: InterviewSession,
        scores: Dict[str, float]
    ) -> str:
        """Generate comprehensive overall feedback"""
        try:
            # Format question results
            question_results = []
            for i, answer in enumerate(session.answers, 1):
                question_results.append(
                    f"Q{i}: {answer.get('question', '')[:50]}... "
                    f"Score: {answer.get('score', 0)}"
                )

            prompt = ChatPromptTemplate.from_template(self.OVERALL_FEEDBACK_PROMPT)
            chain = self.llm_service.create_chain(prompt)

            result = await self.llm_service.invoke_chain(chain, {
                "job_type": session.job_type,
                "interview_type": session.interview_type,
                "difficulty": session.difficulty,
                "question_results": "\n".join(question_results),
                "average_score": scores.get("overall", 0),
                "technical_score": scores.get("technical", 0),
                "communication_score": scores.get("communication", 0)
            })

            return result

        except Exception as e:
            logger.warning(f"Error generating overall feedback: {e}")
            return f"Overall Score: {scores.get('overall', 0)}%. Keep practicing to improve your interview skills!"

    async def _save_interview_to_db(self, session: InterviewSession):
        """Save interview session to database"""
        try:
            async with get_db_session() as db_session:
                interview = MockInterview(
                    id=session.id,
                    userId=session.user_id,
                    jobType=session.job_type,
                    difficulty=session.difficulty,
                    interviewType=session.interview_type,
                    focusAreas=json.dumps([]),
                    questions=json.dumps([
                        {"id": q.id, "question": q.question, "category": q.category}
                        for q in session.questions
                    ]),
                    status="STARTED"
                )
                db_session.add(interview)
                await db_session.commit()
        except Exception as e:
            logger.error(f"Error saving interview to DB: {e}")

    async def _update_interview_in_db(self, session: InterviewSession):
        """Update interview session in database"""
        try:
            async with get_db_session() as db_session:
                from sqlalchemy import update
                stmt = update(MockInterview).where(
                    MockInterview.id == session.id
                ).values(
                    questions=json.dumps([
                        {**a, "question": a.get("question", "")}
                        for a in session.answers
                    ]),
                    status=session.status,
                    overallScore=sum(a.get("score", 0) for a in session.answers) / len(session.answers) if session.answers else None
                )
                await db_session.execute(stmt)
                await db_session.commit()
        except Exception as e:
            logger.error(f"Error updating interview in DB: {e}")

    async def _complete_interview(self, session: InterviewSession):
        """Mark interview as complete and calculate final scores"""
        scores = self._calculate_scores(session)

        try:
            async with get_db_session() as db_session:
                from sqlalchemy import update
                stmt = update(MockInterview).where(
                    MockInterview.id == session.id
                ).values(
                    status="COMPLETED",
                    overallScore=scores.get("overall"),
                    technicalScore=scores.get("technical"),
                    communicationScore=scores.get("communication"),
                    problemSolvingScore=scores.get("problem_solving"),
                    completedAt=datetime.utcnow()
                )
                await db_session.execute(stmt)
                await db_session.commit()
        except Exception as e:
            logger.error(f"Error completing interview in DB: {e}")

    async def _load_interview_from_db(self, session_id: str) -> Optional[InterviewSession]:
        """Load interview session from database"""
        try:
            async with get_db_session() as db_session:
                from sqlalchemy import select
                result = await db_session.execute(
                    select(MockInterview).where(MockInterview.id == session_id)
                )
                interview = result.scalar_one_or_none()
                if not interview:
                    return None

                questions_data = json.loads(interview.questions) if interview.questions else []
                questions = [
                    InterviewQuestion(
                        id=q.get("id", f"q_{i}"),
                        question=q.get("question", ""),
                        category=q.get("category", "general"),
                        difficulty=interview.difficulty
                    )
                    for i, q in enumerate(questions_data)
                ]

                session = InterviewSession(
                    id=interview.id,
                    user_id=interview.userId,
                    job_type=interview.jobType,
                    difficulty=interview.difficulty,
                    interview_type=interview.interviewType,
                    questions=questions,
                    status=interview.status,
                    started_at=interview.startedAt
                )

                # Reconstruct answers from questions data
                session.answers = [
                    q for q in questions_data if q.get("answer")
                ]

                return session

        except Exception as e:
            logger.error(f"Error loading interview from DB: {e}")
            return None


# Global instance
mock_interview_service = MockInterviewService()
