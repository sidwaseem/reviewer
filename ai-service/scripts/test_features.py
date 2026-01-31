import asyncio
import sys
import os
import json

# Add parent dir to path
sys.path.append(os.path.join(os.path.dirname(__file__), ".."))

from app.services.job_aggregator import job_aggregator
from app.services.mock_interview_service import mock_interview_service
from app.services.salary_negotiation_service import salary_negotiation_service
from app.db import get_db_session
from app.db.models import User, CV, JobSource, JobMatch

async def test_job_aggregator():
    print("\n--- Testing Job Aggregator ---")
    try:
        print("Running ingestion from all active sources...")
        total = await job_aggregator.ingest_jobs()
        print(f"Ingested {total} jobs and matched them.")
        
        async with get_db_session() as session:
            # Check for matches
            from sqlalchemy import func, select
            res = await session.execute(select(func.count(JobMatch.id)))
            count = res.scalar()
            print(f"Total Job Matches in DB: {count}")

    except Exception as e:
        print(f"Job Aggregator Error: {e}")
        import traceback
        traceback.print_exc()

async def test_mock_interview():
    print("\n--- Testing Mock Interview ---")
    try:
        async with get_db_session() as session:
            from sqlalchemy import select
            res = await session.execute(select(User).limit(1))
            user = res.scalar()
            if not user:
                print("No user found.")
                return

            print(f"Starting interview for user {user.id}...")
            # start_interview returns an InterviewSession object
            interview_session = await mock_interview_service.start_interview(user.id, "Software Engineer")
            interview_id = interview_session.id
            first_question = interview_session.questions[0] if interview_session.questions else None
            print(f"Interview Started! (ID: {interview_id})")
            if first_question:
                print(f"First Question: {first_question.question}")

            print("\nSubmitting answer...")
            # submit_answer returns (InterviewFeedback, Optional[InterviewQuestion])
            feedback, next_question = await mock_interview_service.submit_answer(
                interview_id,
                "I have 5 years of experience with Python and FastAPI."
            )
            print(f"Feedback: {feedback.detailed_feedback[:100] if feedback.detailed_feedback else 'N/A'}...")
            print(f"Score: {feedback.score}")
            
    except Exception as e:
        print(f"Mock Interview Error: {e}")
        import traceback
        traceback.print_exc()

async def test_salary_negotiation():
    print("\n--- Testing Salary Negotiation ---")
    try:
        print("Getting market rate for Senior Software Engineer in San Francisco...")
        data = await salary_negotiation_service.get_market_rate("Senior Software Engineer", "San Francisco", "Senior")
        print(f"Market Data: {json.dumps(data, indent=2)}")
        
        print("\nGetting practice scenarios...")
        scenarios = salary_negotiation_service.get_practice_scenarios()
        if scenarios:
            # Scenarios is a list of dicts
            print(f"Found {len(scenarios)} scenarios. First: {scenarios[0]['title']}")
        
    except Exception as e:
        print(f"Salary Negotiation Error: {e}")
        import traceback
        traceback.print_exc()

async def main():
    await test_job_aggregator()
    await test_mock_interview()
    await test_salary_negotiation()

if __name__ == "__main__":
    asyncio.run(main())
