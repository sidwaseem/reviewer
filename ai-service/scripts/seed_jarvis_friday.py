"""
Jarvis & Friday Feature Seeding Script
Populates the database with test data for new features:
- Job Sources & External Jobs (Phase 4)
- User Preferences & Conversations (Phase 1)
- Mock Interviews & Negotiation Data (Phase 5)
"""

import asyncio
import uuid
import json
import random
from datetime import datetime, timedelta
from sqlalchemy import select

from app.db import get_db_session
from app.db.models import (
    User, CV, JobSource, ExternalJob, 
    Conversation, Message, UserPreferences,
    MockInterview, JobMatch, Job
)

async def seed_new_features():
    print("🌱 Starting Jarvis & Friday Feature Seeding...")
    
    async with get_db_session() as session:
        # 1. Get some existing users (Job Seekers)
        user_query = select(User).where(User.role == "JOB_SEEKER").limit(5)
        result = await session.execute(user_query)
        users = result.scalars().all()
        
        if not users:
            print("❌ No job seekers found. Please run the main Prisma seed first.")
            return

        # 2. Seed Job Sources
        print("Feeding Job Sources...")
        sources = [
            {"name": "LinkedIn", "type": "API"},
            {"name": "Indeed", "type": "API"},
            {"name": "Glassdoor", "type": "API"},
            {"name": "Internal Scraper", "type": "SCRAPER"}
        ]
        
        job_sources = []
        for s_data in sources:
            source = JobSource(
                id=str(uuid.uuid4())[:25],
                name=s_data["name"],
                type=s_data["type"],
                config=json.dumps({"active": True, "frequency": "hourly"}),
                isActive=True
            )
            session.add(source)
            job_sources.append(source)
        
        await session.flush() # Get IDs

        # 3. Seed External Jobs
        print("Feeding External Jobs...")
        external_jobs = []
        titles = ["Full Stack Engineer", "Senior Backend Developer", "Product Manager", "UI/UX Designer", "Data Scientist"]
        companies = ["TechNexus", "InnovateSoft", "AlphaCloud", "DataPrime", "PixelPerfect"]
        
        for i in range(20):
            source = random.choice(job_sources)
            ext_job = ExternalJob(
                id=str(uuid.uuid4())[:25],
                sourceId=source.id,
                externalId=f"ext_{i}",
                title=random.choice(titles),
                company=random.choice(companies),
                location=random.choice(["Remote", "San Francisco, CA", "New York, NY", "Austin, TX"]),
                salary=json.dumps({"min": 100000 + (r := random.randint(0, 50)) * 1000, "max": 150000 + r * 1000, "currency": "USD"}),
                description="This is a highly exciting role at a fast-growing company. We need someone with strong skills and passion.",
                url=f"https://example.com/jobs/{i}",
                postedAt=datetime.utcnow() - timedelta(days=random.randint(0, 10))
            )
            session.add(ext_job)
            external_jobs.append(ext_job)

        # 4. Seed User Preferences & Conversations for Sample Users
        print("Feeding Conversations and Preferences...")
        for user in users:
            # Preferences
            prefs = UserPreferences(
                id=str(uuid.uuid4())[:25],
                userId=user.id,
                preferredRoles=json.dumps(["Software Engineer", "Developer"]),
                preferredLocations=json.dumps(["Remote", "San Francisco"]),
                salaryMin=120000,
                jobSearchStatus="ACTIVE"
            )
            session.add(prefs)
            
            # Conversation with Jarvis
            conv = Conversation(
                id=str(uuid.uuid4())[:25],
                userId=user.id,
                agentType="JARVIS",
                title="Job Search Assistance",
                status="ACTIVE"
            )
            session.add(conv)
            await session.flush()
            
            # Messages
            msgs = [
                Message(id=str(uuid.uuid4())[:25], conversationId=conv.id, role="USER", content="Hi Jarvis, I'm looking for a new role in React development."),
                Message(id=str(uuid.uuid4())[:25], conversationId=conv.id, role="ASSISTANT", content="Hello! I'd be happy to help. Based on your profile, I've found a few React roles that might interest you.")
            ]
            for m in msgs: session.add(m)
            
            # Mock Interview
            interview = MockInterview(
                id=str(uuid.uuid4())[:25],
                userId=user.id,
                jobType="Full Stack Engineer",
                difficulty="MEDIUM",
                status="COMPLETED",
                overallScore=85.0,
                questions=json.dumps([
                    {"question": "How do you handle state management in React?", "answer": "I prefer using Context API or Redux depending on scale.", "score": 90},
                    {"question": "Explain the difference between a join and a subquery.", "answer": "Joins are usually more efficient for large datasets.", "score": 80}
                ])
            )
            session.add(interview)

        await session.commit()
        print("✅ Jarvis & Friday Feature Seeding Completed Successfully!")

if __name__ == "__main__":
    asyncio.run(seed_new_features())
