from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import declarative_base
from app.core.config import settings
from urllib.parse import urlparse, parse_qs, urlencode, urlunparse
from contextlib import asynccontextmanager

# Fix for shared environment variable with Prisma
database_url = settings.DATABASE_URL
if database_url.startswith("postgresql://"):
    database_url = database_url.replace("postgresql://", "postgresql+asyncpg://", 1)

# Remove 'schema' query parameter if present as it causes issues with asyncpg
if "schema=" in database_url:
    parsed = urlparse(database_url)
    query_params = parse_qs(parsed.query)
    if "schema" in query_params:
        # We can optionally use the schema to set search_path if needed, 
        # but for now we just remove it to fix the connection error.
        # schema_name = query_params["schema"][0]
        del query_params["schema"]
        new_query = urlencode(query_params, doseq=True)
        parsed = parsed._replace(query=new_query)
        database_url = urlunparse(parsed)

# Determine if we're using SQLite
is_sqlite = database_url.startswith("sqlite")

# Create async engine with appropriate options
engine_kwargs = {
    "echo": settings.DATABASE_ECHO,
    "future": True,
}

# SQLite doesn't support connection pooling the same way
if not is_sqlite:
    engine_kwargs.update({
        "pool_pre_ping": True,
        "pool_size": 10,
        "max_overflow": 20,
    })
else:
    # SQLite-specific settings
    engine_kwargs["connect_args"] = {"check_same_thread": False}

engine = create_async_engine(database_url, **engine_kwargs)

# Create async session factory
AsyncSessionLocal = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False,
)

# Base class for models
Base = declarative_base()

# Dependency to get database session
async def get_db():
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


# Context manager for getting database session
@asynccontextmanager
async def get_db_session():
    """Async context manager for database sessions."""
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()
