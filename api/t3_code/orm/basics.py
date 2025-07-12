import os
import time
import logging
import sqlalchemy
from sqlalchemy import MetaData
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Database connection details
def read_raw_docker_secret(secret_name):
    try:
        with open(f'/run/secrets/{secret_name}', 'r') as secret_file:
            return secret_file.read().strip()
    except IOError:
        return os.environ.get(f'SECRET_{secret_name.upper()}', '')

# Read the full DATABASE_URL from Docker secrets or environment variable
DATABASE_URL = read_raw_docker_secret('postgres_connection')

# Retry loop for database engine creation
engine = None
for attempt in range(1, 6):
    try:
        engine = create_async_engine(DATABASE_URL)
        logger.info(f"Database engine created successfully on attempt {attempt}.")
        break
    except Exception as e:
        logger.error(f"Attempt {attempt} failed to create database engine: {e}")
        if attempt < 5:
            logger.info("Retrying in 5 seconds...")
            time.sleep(5)
        else:
            logger.critical("All 5 attempts to create database engine failed. Raising exception.")
            raise

# Load the database schema
metadata = MetaData()

# Create async session maker
AsyncSessionLocal = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False,
)

Base = declarative_base()

# Helper function to get async DB session
async def get_db():
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()

# Async function to check database connection
async def check_database_connection():
    try:
        async with engine.connect() as connection:
            await connection.execute(sqlalchemy.text("SELECT 1"))
            print("Connection to the database was successful.")
    except Exception as e:
        print(f"Connection to the database failed. Error: {e}")

# Async function to load metadata
async def load_metadata():
    async with engine.connect() as connection:
        await connection.run_sync(metadata.reflect)
        print(f"Available Tables: {list(metadata.tables.keys())}")