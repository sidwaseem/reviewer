
import asyncio
import os
import sys

# Add the project root to sys.path
sys.path.append(r"c:\Users\admin\projects\ai-service")

from app.db.database import engine

async def test_connect():
    try:
        print(f"Testing connection with URL: {engine.url}")
        async with engine.connect() as conn:
            print("Connected successfully")
    except Exception as e:
        print(f"Connection failed: {e}")
    finally:
        await engine.dispose()

if __name__ == "__main__":
    asyncio.run(test_connect())
