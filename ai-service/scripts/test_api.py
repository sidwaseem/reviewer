import requests
import json
import asyncio
import sys
import os

# Add parent dir to path to import app
sys.path.append(os.path.join(os.path.dirname(__file__), ".."))

from app.db import get_db_session
from app.db.models import User
from sqlalchemy import select

BASE_URL = "http://localhost:8000/api/chat"

async def get_test_user_id():
    async with get_db_session() as session:
        result = await session.execute(select(User).limit(1))
        user = result.scalar()
        if user:
            return user.id
    return None

async def main():
    user_id = await get_test_user_id()
    if not user_id:
        print("No users found in DB. Run seed first.")
        return

    print(f"Using test user ID: {user_id}")
    
    # 1. Start Conversation
    print("--- Testing Jarvis Chat ---")
    print("Starting conversation...")
    start_resp = requests.post(
        f"{BASE_URL}/start?user_id={user_id}",
        json={"agent_type": "JARVIS", "title": "Career Help"}
    )
    if start_resp.status_code != 200:
        print(f"Error starting: {start_resp.text}")
        return
    
    conv_id = start_resp.json()["conversation_id"]
    print(f"Started! Conv ID: {conv_id}")
    
    # 2. Send Message
    print("\nSending message: 'Help me find a Python developer job'...")
    msg_resp = requests.post(
        f"{BASE_URL}/message?user_id={user_id}",
        json={"conversation_id": conv_id, "message": "Help me find a Python developer job"}
    )
    print("Message 1 response received.")
    if msg_resp.status_code != 200:
        print(f"Error sending: {msg_resp.text}")
        return
        
    res = msg_resp.json()
    print(f"Jarvis: {res['response'][:100]}...")
    if res.get('jobs'):
        print(f"Jobs found: {len(res['jobs'])}")
        
    # 3. Test Mock Interview
    print("\nSending message: 'Start a mock interview for React'...")
    msg_resp = requests.post(
        f"{BASE_URL}/message?user_id={user_id}",
        json={"conversation_id": conv_id, "message": "Start a mock interview for React"}
    )
    print("Message 2 response received.")
    if msg_resp.status_code == 200:
        print(f"Jarvis: {msg_resp.json()['response'][:200]}...")
    else:
        print(f"Error: {msg_resp.text}")

if __name__ == "__main__":
    asyncio.run(main())
