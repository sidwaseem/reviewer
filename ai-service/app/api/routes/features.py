"""
Advanced Features API Routes - Mock interviews, salary negotiation, cover letters, and application assistance.
"""

from datetime import datetime
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field
import logging

from app.services.mock_interview_service import mock_interview_service
from app.services.salary_negotiation_service import salary_negotiation_service
from app.services.cover_letter_service import cover_letter_service
from app.services.application_assistant_service import application_assistant_service

logger = logging.getLogger(__name__)

router = APIRouter()


# =============================================================================
# MOCK INTERVIEW ENDPOINTS
# =============================================================================

class StartInterviewRequest(BaseModel):
    job_type: str = Field(..., description="Target job type/role")
    difficulty: str = Field(default="MEDIUM", description="EASY, MEDIUM, or HARD")
    interview_type: str = Field(default="GENERAL", description="GENERAL, TECHNICAL, BEHAVIORAL")
    focus_areas: Optional[List[str]] = None
    num_questions: int = Field(default=5, ge=1, le=10)


class SubmitAnswerRequest(BaseModel):
    answer: str = Field(..., min_length=10, description="Candidate's answer")


@router.post("/interview/start")
async def start_interview(
    request: StartInterviewRequest,
    user_id: str = Query(..., description="User ID")
):
    """Start a new mock interview session"""
    try:
        session = await mock_interview_service.start_interview(
            user_id=user_id,
            job_type=request.job_type,
            difficulty=request.difficulty,
            interview_type=request.interview_type,
            focus_areas=request.focus_areas,
            num_questions=request.num_questions
        )

        first_question = session.questions[0] if session.questions else None

        return {
            "session_id": session.id,
            "job_type": session.job_type,
            "difficulty": session.difficulty,
            "interview_type": session.interview_type,
            "total_questions": len(session.questions),
            "current_question": {
                "id": first_question.id,
                "question": first_question.question,
                "category": first_question.category,
                "time_limit_seconds": first_question.time_limit_seconds
            } if first_question else None,
            "started_at": session.started_at.isoformat()
        }

    except Exception as e:
        logger.error(f"Error starting interview: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/interview/{session_id}/answer")
async def submit_interview_answer(
    session_id: str,
    request: SubmitAnswerRequest,
    user_id: str = Query(..., description="User ID")
):
    """Submit an answer for the current interview question"""
    try:
        feedback, next_question = await mock_interview_service.submit_answer(
            session_id=session_id,
            answer=request.answer
        )

        return {
            "feedback": {
                "score": feedback.score,
                "strengths": feedback.strengths,
                "improvements": feedback.improvements,
                "sample_answer": feedback.sample_answer,
                "detailed_feedback": feedback.detailed_feedback
            },
            "next_question": {
                "id": next_question.id,
                "question": next_question.question,
                "category": next_question.category,
                "time_limit_seconds": next_question.time_limit_seconds
            } if next_question else None,
            "interview_complete": next_question is None
        }

    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        logger.error(f"Error submitting answer: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/interview/{session_id}/results")
async def get_interview_results(
    session_id: str,
    user_id: str = Query(..., description="User ID")
):
    """Get complete results for a finished interview"""
    try:
        results = await mock_interview_service.get_interview_results(session_id)
        return results

    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        logger.error(f"Error getting results: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# =============================================================================
# SALARY NEGOTIATION ENDPOINTS
# =============================================================================

class MarketRateRequest(BaseModel):
    role: str
    location: str
    experience: str = Field(default="Mid-level")
    skills: Optional[List[str]] = None
    industry: Optional[str] = None


class StartNegotiationRequest(BaseModel):
    scenario_id: Optional[str] = None
    custom_scenario: Optional[Dict[str, Any]] = None


class NegotiationResponseRequest(BaseModel):
    response: str = Field(..., min_length=10)


class OfferComparisonRequest(BaseModel):
    offers: List[Dict[str, Any]]
    priorities: Optional[List[str]] = None


@router.post("/salary/market-rate")
async def get_market_rate(request: MarketRateRequest):
    """Get salary market rate information for a role"""
    try:
        data = await salary_negotiation_service.get_market_rate(
            role=request.role,
            location=request.location,
            experience=request.experience,
            skills=request.skills,
            industry=request.industry
        )
        return data

    except Exception as e:
        logger.error(f"Error getting market rate: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/salary/scenarios")
async def get_negotiation_scenarios():
    """Get available negotiation practice scenarios"""
    return salary_negotiation_service.get_practice_scenarios()


@router.post("/salary/practice/start")
async def start_negotiation_practice(
    request: StartNegotiationRequest,
    user_id: str = Query(..., description="User ID")
):
    """Start a negotiation practice session"""
    try:
        result = await salary_negotiation_service.start_practice_session(
            user_id=user_id,
            scenario_id=request.scenario_id,
            custom_scenario=request.custom_scenario
        )
        return result

    except Exception as e:
        logger.error(f"Error starting practice: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/salary/practice/{session_id}/respond")
async def submit_negotiation_response(
    session_id: str,
    request: NegotiationResponseRequest,
    user_id: str = Query(..., description="User ID")
):
    """Submit a response in a negotiation practice session"""
    try:
        feedback, employer_followup = await salary_negotiation_service.submit_response(
            session_id=session_id,
            response=request.response
        )

        return {
            "feedback": {
                "score": feedback.score,
                "effectiveness": feedback.effectiveness,
                "strengths": feedback.strengths,
                "improvements": feedback.improvements,
                "suggested_response": feedback.suggested_response,
                "tactics_used": feedback.tactics_used
            },
            "employer_response": employer_followup
        }

    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        logger.error(f"Error submitting response: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/salary/compare-offers")
async def compare_job_offers(request: OfferComparisonRequest):
    """Compare multiple job offers"""
    try:
        comparison = await salary_negotiation_service.compare_offers(
            offers=request.offers,
            priorities=request.priorities
        )

        return {
            "recommended_offer_id": comparison.recommended_offer_id,
            "total_value_ranking": comparison.total_value_ranking,
            "analysis": comparison.analysis,
            "key_factors": comparison.key_factors,
            "recommendation_reasoning": comparison.recommendation_reasoning
        }

    except Exception as e:
        logger.error(f"Error comparing offers: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# =============================================================================
# COVER LETTER ENDPOINTS
# =============================================================================

class CoverLetterRequest(BaseModel):
    candidate: Dict[str, Any]
    job: Dict[str, Any]
    company: Optional[Dict[str, Any]] = None
    tone: str = Field(default="professional")
    custom_points: Optional[List[str]] = None


class ImproveCoverLetterRequest(BaseModel):
    original_letter: str
    feedback: str
    job: Dict[str, Any]


class AnalyzeCoverLetterRequest(BaseModel):
    cover_letter: str
    job: Optional[Dict[str, Any]] = None


@router.post("/cover-letter/generate")
async def generate_cover_letter(request: CoverLetterRequest):
    """Generate a personalized cover letter"""
    try:
        result = await cover_letter_service.generate_cover_letter(
            candidate=request.candidate,
            job=request.job,
            company=request.company,
            tone=request.tone,
            custom_points=request.custom_points
        )
        return result

    except Exception as e:
        logger.error(f"Error generating cover letter: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/cover-letter/improve")
async def improve_cover_letter(request: ImproveCoverLetterRequest):
    """Improve an existing cover letter based on feedback"""
    try:
        result = await cover_letter_service.improve_cover_letter(
            original_letter=request.original_letter,
            feedback=request.feedback,
            job=request.job
        )
        return result

    except Exception as e:
        logger.error(f"Error improving cover letter: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/cover-letter/analyze")
async def analyze_cover_letter(request: AnalyzeCoverLetterRequest):
    """Analyze a cover letter and provide improvement suggestions"""
    try:
        result = await cover_letter_service.analyze_cover_letter(
            cover_letter=request.cover_letter,
            job=request.job
        )
        return result

    except Exception as e:
        logger.error(f"Error analyzing cover letter: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/cover-letter/tones")
async def get_cover_letter_tones():
    """Get available cover letter tone options"""
    return cover_letter_service.get_available_tones()


# =============================================================================
# APPLICATION ASSISTANT ENDPOINTS
# =============================================================================

class CompanyResearchRequest(BaseModel):
    company_name: str
    industry: Optional[str] = None
    job_role: Optional[str] = None


class ApplicationChecklistRequest(BaseModel):
    job_title: str
    company_name: str
    requirements: Optional[str] = None
    deadline: Optional[str] = None


class FollowUpRequest(BaseModel):
    job_title: str
    company_name: str
    applied_date: str
    status: str = Field(default="submitted")
    followup_history: Optional[List[str]] = None


class ThankYouNoteRequest(BaseModel):
    interviewer_name: str
    job_title: str
    company_name: str
    interview_highlights: Optional[List[str]] = None
    tone: str = Field(default="professional")


class InterviewTalkingPointsRequest(BaseModel):
    job_title: str
    company_name: str
    candidate_background: Dict[str, Any]
    job_requirements: Optional[str] = None


@router.post("/application/research-company")
async def research_company(request: CompanyResearchRequest):
    """Research a company for job application preparation"""
    try:
        result = await application_assistant_service.research_company(
            company_name=request.company_name,
            industry=request.industry,
            job_role=request.job_role
        )
        return result

    except Exception as e:
        logger.error(f"Error researching company: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/application/checklist")
async def create_application_checklist(request: ApplicationChecklistRequest):
    """Create a comprehensive application checklist"""
    try:
        result = await application_assistant_service.create_application_checklist(
            job_title=request.job_title,
            company_name=request.company_name,
            requirements=request.requirements,
            deadline=request.deadline
        )
        return result

    except Exception as e:
        logger.error(f"Error creating checklist: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/application/followup-strategy")
async def get_followup_strategy(request: FollowUpRequest):
    """Get a follow-up strategy for an application"""
    try:
        result = await application_assistant_service.get_followup_strategy(
            job_title=request.job_title,
            company_name=request.company_name,
            applied_date=request.applied_date,
            status=request.status,
            followup_history=request.followup_history
        )
        return result

    except Exception as e:
        logger.error(f"Error getting follow-up strategy: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/application/thank-you-note")
async def generate_thank_you_note(request: ThankYouNoteRequest):
    """Generate a thank you note after an interview"""
    try:
        result = await application_assistant_service.generate_thank_you_note(
            interviewer_name=request.interviewer_name,
            job_title=request.job_title,
            company_name=request.company_name,
            interview_highlights=request.interview_highlights,
            tone=request.tone
        )
        return {"thank_you_note": result}

    except Exception as e:
        logger.error(f"Error generating thank you note: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/application/talking-points")
async def prepare_talking_points(request: InterviewTalkingPointsRequest):
    """Prepare interview talking points"""
    try:
        result = await application_assistant_service.prepare_interview_talking_points(
            job_title=request.job_title,
            company_name=request.company_name,
            candidate_background=request.candidate_background,
            job_requirements=request.job_requirements
        )
        return result

    except Exception as e:
        logger.error(f"Error preparing talking points: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/application/analyze")
async def analyze_applications(
    applications: List[Dict[str, Any]],
    user_id: str = Query(..., description="User ID")
):
    """Analyze application history and provide insights"""
    try:
        result = await application_assistant_service.analyze_applications(applications)
        return result

    except Exception as e:
        logger.error(f"Error analyzing applications: {e}")
        raise HTTPException(status_code=500, detail=str(e))
