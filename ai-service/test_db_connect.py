
import asyncio
from sqlalchemy.ext.asyncio import create_async_engine
import os

# Simulate the URL we saw
url = "postgresql+asyncpg://user:password@localhost:5432/reviewer?schema=public"

async def test_connect():
    try:
        engine = create_async_engine(url)
        async with engine.connect() as conn:
            print("Connected successfully")
    except Exception as e:
        print(f"Caught expected error: {e}")

if __name__ == "__main__":
    asyncio.run(test_connect())
