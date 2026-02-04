"""
CV Analysis API Routes.
Works with the shared Prisma schema from the Next.js app.
"""
from fastapi import APIRouter, HTTPException, Depends, Query
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from app.db import (
    get_db, CV, Analysis, Job, JobMatch, Skill, CVSkill,
    Experience, Education, Certification, CVStatus, AnalysisType, Company
)
from app.schemas.cv_schemas import (
    CVAnalysisResponse, CVStatusEnum, AnalysisTypeEnum,
    JobMatchListResponse, JobMatchResponse, RecommendationListResponse, RecommendationResponse,
    PersonalInfo, ProfessionalInfo, Skills, ATSBreakdown
)
from app.services.cv_parser import cv_parser
from app.services.ats_scorer import ats_scorer
from app.services.job_matcher import job_matcher
from app.services.recommendation_engine import recommendation_engine
from app.utils.cuid import generate_cuid
from datetime import datetime
from typing import List
import json
import logging

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/analyze/{cv_id}", response_model=CVAnalysisResponse)
async def analyze_cv(
    cv_id: str,
    force: bool = Query(default=False, description="Force fresh analysis, bypassing any cached data"),
    mode: str = Query(default="fast", description="Parsing mode: 'ultra_fast' (1 LLM call), 'fast' (2-3 calls), 'full' (4 calls)"),
    db: AsyncSession = Depends(get_db)
):
    """
    Analyze a CV that was uploaded via the Next.js app.
    Extracts information, calculates ATS score, and stores analysis.

    - **force=true**: Regenerate analysis from scratch
    - **mode**: Parsing speed - 'ultra_fast' for local LLMs, 'fast' (default), 'full' for cloud LLMs
    """
    try:
        # Get CV from database (created by Next.js app)
        result = await db.execute(select(CV).where(CV.id == cv_id))
        cv = result.scalar_one_or_none()

        if not cv:
            raise HTTPException(status_code=404, detail="CV not found")

        if not cv.rawText:
            raise HTTPException(
                status_code=400,
                detail="CV text not available. Please ensure the CV has been parsed."
            )

        # Update status to analyzing
        cv.status = CVStatus.ANALYZING.value
        await db.commit()

        try:
            # Parse CV using LangChain (with configurable mode for local LLM optimization)
            summary, personal_info, professional_info, skills = await cv_parser.parse_cv(cv.rawText, mode=mode)

            # Calculate ATS score
            ats_score, ats_breakdown, ats_suggestions = ats_scorer.calculate_ats_score(
                cv.rawText, skills, professional_info, summary
            )

            # Update CV with parsed data
            cv.summary = summary
            cv.parsedEmail = personal_info.email
            cv.parsedPhone = personal_info.phone
            cv.parsedLocation = personal_info.location
            cv.parsedLinkedIn = personal_info.linkedin

            # Store full parsed data as JSON
            parsed_data = {
                "personal_info": personal_info.dict(),
                "professional_info": professional_info.dict(),
                "skills": skills.dict()
            }
            cv.parsedData = json.dumps(parsed_data)

            # Check for existing ATS analysis
            result = await db.execute(
                select(Analysis).where(
                    and_(
                        Analysis.cvId == cv_id,
                        Analysis.type == AnalysisType.ATS.value,
                        Analysis.isLatest == True
                    )
                )
            )
            existing_analysis = result.scalar_one_or_none()

            # Mark old analysis as not latest if exists
            if existing_analysis:
                existing_analysis.isLatest = False

            # Create new analysis record
            analysis = Analysis(
                id=generate_cuid(),
                cvId=cv_id,
                type=AnalysisType.ATS.value,
                version=1,
                score=ats_score,  # Already 0-100 from ats_scorer
                grade=_score_to_grade(ats_score / 100),  # Convert to 0-1 for grading
                summary=summary,
                findings=json.dumps({
                    "personal_info": personal_info.dict(),
                    "professional_info": professional_info.dict(),
                    "skills": skills.dict(),
                    "ats_breakdown": ats_breakdown.dict()
                }),
                recommendations=json.dumps(ats_suggestions),
                modelVersion="langchain-v2",
                isLatest=True
            )
            db.add(analysis)

            # Update CV status
            cv.status = CVStatus.ANALYZED.value
            cv.processedAt = datetime.utcnow()
            await db.commit()
            await db.refresh(analysis)

            response_data = CVAnalysisResponse(
                cv_id=cv_id,
                summary=summary,
                personal_info=personal_info,
                professional_info=professional_info,
                skills=skills,
                ats_score=ats_score,  # Already 0-100 from ats_scorer
                ats_breakdown=ats_breakdown,
                ats_suggestions=ats_suggestions,
                status=CVStatusEnum(cv.status),
                created_at=analysis.createdAt
            )

            # Return with cache-control headers to prevent caching
            return JSONResponse(
                content=response_data.model_dump(mode="json"),
                headers={
                    "Cache-Control": "no-cache, no-store, must-revalidate",
                    "Pragma": "no-cache",
                    "Expires": "0"
                }
            )

        except Exception as e:
            logger.error(f"Analysis failed for CV {cv_id}: {str(e)}")
            cv.status = CVStatus.FAILED.value
            cv.statusMessage = str(e)
            await db.commit()
            raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error analyzing CV {cv_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/analysis/{cv_id}", response_model=CVAnalysisResponse)
async def get_cv_analysis(
    cv_id: str,
    db: AsyncSession = Depends(get_db)
):
    """
    Retrieve stored CV analysis results.
    """
    try:
        # Get CV
        result = await db.execute(select(CV).where(CV.id == cv_id))
        cv = result.scalar_one_or_none()

        if not cv:
            raise HTTPException(status_code=404, detail="CV not found")

        # Get latest ATS analysis
        result = await db.execute(
            select(Analysis).where(
                and_(
                    Analysis.cvId == cv_id,
                    Analysis.type == AnalysisType.ATS.value,
                    Analysis.isLatest == True
                )
            )
        )
        analysis = result.scalar_one_or_none()

        if not analysis:
            raise HTTPException(
                status_code=404,
                detail="CV analysis not found. Please analyze the CV first."
            )

        # Parse findings JSON
        findings = json.loads(analysis.findings) if analysis.findings else {}
        recommendations = json.loads(analysis.recommendations) if analysis.recommendations else []

        personal_info = PersonalInfo(**findings.get("personal_info", {})) if findings.get("personal_info") else None
        professional_info = ProfessionalInfo(**findings.get("professional_info", {})) if findings.get("professional_info") else None
        skills = Skills(**findings.get("skills", {})) if findings.get("skills") else None
        ats_breakdown = ATSBreakdown(**findings.get("ats_breakdown", {})) if findings.get("ats_breakdown") else None

        response_data = CVAnalysisResponse(
            cv_id=cv_id,
            summary=analysis.summary,
            personal_info=personal_info,
            professional_info=professional_info,
            skills=skills,
            ats_score=analysis.score,
            ats_breakdown=ats_breakdown,
            ats_suggestions=recommendations,
            status=CVStatusEnum(cv.status),
            created_at=analysis.createdAt
        )

        # Return with cache-control headers to prevent caching
        return JSONResponse(
            content=response_data.model_dump(mode="json"),
            headers={
                "Cache-Control": "no-cache, no-store, must-revalidate",
                "Pragma": "no-cache",
                "Expires": "0"
            }
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting analysis for CV {cv_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/match/{cv_id}", response_model=JobMatchListResponse)
async def match_jobs(
    cv_id: str,
    top_n: int = 10,
    db: AsyncSession = Depends(get_db)
):
    """
    Find matching jobs for a CV.
    """
    try:
        # Get CV with analysis
        result = await db.execute(select(CV).where(CV.id == cv_id))
        cv = result.scalar_one_or_none()

        if not cv:
            raise HTTPException(status_code=404, detail="CV not found")

        # Get analysis
        result = await db.execute(
            select(Analysis).where(
                and_(
                    Analysis.cvId == cv_id,
                    Analysis.type == AnalysisType.ATS.value,
                    Analysis.isLatest == True
                )
            )
        )
        analysis = result.scalar_one_or_none()

        if not analysis:
            raise HTTPException(
                status_code=404,
                detail="CV analysis not found. Please analyze the CV first."
            )

        # Get all active/published jobs
        result = await db.execute(
            select(Job).where(
                and_(
                    Job.status == "PUBLISHED",
                    Job.deletedAt.is_(None)
                )
            )
        )
        jobs = result.scalars().all()

        if not jobs:
            return JobMatchListResponse(
                cv_id=cv_id,
                matches=[],
                total_matches=0
            )

        # Fetch company names for jobs
        company_ids = [job.companyId for job in jobs if job.companyId]
        companies_map = {}
        if company_ids:
            company_result = await db.execute(
                select(Company).where(Company.id.in_(company_ids))
            )
            companies = company_result.scalars().all()
            companies_map = {c.id: c.name for c in companies}

        # Parse analysis findings
        findings = json.loads(analysis.findings) if analysis.findings else {}
        skills = Skills(**findings.get("skills", {})) if findings.get("skills") else Skills()
        professional_info = ProfessionalInfo(**findings.get("professional_info", {})) if findings.get("professional_info") else ProfessionalInfo()

        # Match jobs with company names
        matches = await job_matcher.match_jobs(
            analysis.summary or "",
            skills,
            professional_info,
            jobs,
            top_n,
            companies_map
        )

        # Delete old matches for this CV
        result = await db.execute(
            select(JobMatch).where(JobMatch.cvId == cv_id)
        )
        old_matches = result.scalars().all()
        for old_match in old_matches:
            await db.delete(old_match)

        # Store new matches (scores from job_matcher are 0-1, convert to 0-100)
        match_responses = []
        for match in matches:
            overall_score = match["match_score"] * 100
            skill_score = match.get("match_breakdown", {}).get("skills", 0) * 100 if match.get("match_breakdown") else None
            exp_score = match.get("match_breakdown", {}).get("experience", 0) * 100 if match.get("match_breakdown") else None

            job_match = JobMatch(
                id=generate_cuid(),
                cvId=cv_id,
                jobId=match["job_id"],
                overallScore=overall_score,
                skillScore=skill_score,
                experienceScore=exp_score,
                matchDetails=json.dumps(match.get("match_breakdown")),
                strengths=json.dumps(match.get("match_reasons", [])),
                gaps=json.dumps([]),
                status="SUGGESTED"
            )
            db.add(job_match)

            match_responses.append(JobMatchResponse(
                job_id=match["job_id"],
                job_title=match["job_title"],
                company=match["company"],
                location=match.get("location"),
                match_score=overall_score,
                skill_score=skill_score,
                experience_score=exp_score,
                match_breakdown=match.get("match_breakdown", {}),
                match_reasons=match.get("match_reasons", []),
                strengths=match.get("match_reasons", []),
                gaps=[]
            ))

        await db.commit()

        return JobMatchListResponse(
            cv_id=cv_id,
            matches=match_responses,
            total_matches=len(match_responses)
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error matching jobs for CV {cv_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/recommendations/{cv_id}", response_model=RecommendationListResponse)
async def generate_recommendations(
    cv_id: str,
    db: AsyncSession = Depends(get_db)
):
    """
    Generate personalized recommendations for career development.
    Stores recommendations as an Analysis record.
    """
    try:
        # Get CV
        result = await db.execute(select(CV).where(CV.id == cv_id))
        cv = result.scalar_one_or_none()

        if not cv:
            raise HTTPException(status_code=404, detail="CV not found")

        # Get ATS analysis
        result = await db.execute(
            select(Analysis).where(
                and_(
                    Analysis.cvId == cv_id,
                    Analysis.type == AnalysisType.ATS.value,
                    Analysis.isLatest == True
                )
            )
        )
        ats_analysis = result.scalar_one_or_none()

        if not ats_analysis:
            raise HTTPException(
                status_code=404,
                detail="CV analysis not found. Please analyze the CV first."
            )

        # Parse findings
        findings = json.loads(ats_analysis.findings) if ats_analysis.findings else {}
        ats_suggestions = json.loads(ats_analysis.recommendations) if ats_analysis.recommendations else []

        skills = Skills(**findings.get("skills", {})) if findings.get("skills") else Skills()
        professional_info = ProfessionalInfo(**findings.get("professional_info", {})) if findings.get("professional_info") else ProfessionalInfo()
        ats_breakdown = ATSBreakdown(**findings.get("ats_breakdown", {})) if findings.get("ats_breakdown") else None

        # Generate recommendations
        recommendations = await recommendation_engine.generate_recommendations(
            ats_analysis.summary or "",
            skills,
            professional_info,
            ats_analysis.score or 0,
            ats_breakdown,
            ats_suggestions
        )

        # Mark old recommendation analysis as not latest
        result = await db.execute(
            select(Analysis).where(
                and_(
                    Analysis.cvId == cv_id,
                    Analysis.type == AnalysisType.RECOMMENDATIONS.value,
                    Analysis.isLatest == True
                )
            )
        )
        old_rec_analysis = result.scalar_one_or_none()
        if old_rec_analysis:
            old_rec_analysis.isLatest = False

        # Create recommendations analysis record
        rec_analysis = Analysis(
            id=generate_cuid(),
            cvId=cv_id,
            type=AnalysisType.RECOMMENDATIONS.value,
            version=1,
            findings=json.dumps(recommendations),
            recommendations=json.dumps([r["title"] for r in recommendations]),
            modelVersion="langchain-v2",
            isLatest=True
        )
        db.add(rec_analysis)
        await db.commit()
        await db.refresh(rec_analysis)

        # Convert to response format
        rec_responses = [
            RecommendationResponse(
                id=f"{rec_analysis.id}_{i}",
                recommendation_type=rec.get("recommendation_type", "general"),
                title=rec.get("title", ""),
                content=rec.get("content", ""),
                priority=rec.get("priority", 1),
                metadata=rec.get("metadata"),
                created_at=rec_analysis.createdAt
            )
            for i, rec in enumerate(recommendations)
        ]

        return RecommendationListResponse(
            cv_id=cv_id,
            recommendations=rec_responses,
            total_recommendations=len(rec_responses)
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error generating recommendations for CV {cv_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


def _score_to_grade(score: float) -> str:
    """Convert a 0-1 score to a letter grade."""
    if score >= 0.9:
        return "A"
    elif score >= 0.8:
        return "B"
    elif score >= 0.7:
        return "C"
    elif score >= 0.6:
        return "D"
    else:
        return "F"
