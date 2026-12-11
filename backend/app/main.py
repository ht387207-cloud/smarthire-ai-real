from contextlib import asynccontextmanager
from datetime import datetime
import logging
import os
from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import inspect as sa_inspect, text
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.config import get_settings
from app.database import engine, Base
import app.models  # Ensure all model tables are registered
from app.routers import (
    auth,
    users,
    resumes,
    analyzer,
    jobs,
    applications,
    saved_jobs,
    candidates,
    notifications,
    dashboard,
)

logger = logging.getLogger("smarthire")
logging.basicConfig(level=logging.INFO)

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application startup and shutdown events."""
    # Ensure upload directory trees exist
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    os.makedirs(os.path.join(settings.UPLOAD_DIR, "avatars"), exist_ok=True)
    os.makedirs("uploads/resumes", exist_ok=True)

    # Initialize database tables
    try:
        Base.metadata.create_all(bind=engine)
        # Safely ensure new columns exist on already-created tables without deleting data
        inspector = sa_inspect(engine)
        if "resumes" in inspector.get_table_names():
            cols = {c["name"] for c in inspector.get_columns("resumes")}
            if "file_content" not in cols:
                col_type = "LONGBLOB" if engine.dialect.name == "mysql" else ("BYTEA" if engine.dialect.name == "postgresql" else "BLOB")
                with engine.begin() as conn:
                    conn.execute(text(f"ALTER TABLE resumes ADD COLUMN file_content {col_type} NULL"))
        logger.info("Database tables initialized successfully.")
    except Exception as e:
        logger.warning(f"Could not auto-create database tables on startup: {e}")

    yield


app = FastAPI(
    title="SmartHire AI",
    description="Intelligent ATS Resume Scoring, Job Recommendation, and Recruitment Pipeline API",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs" if settings.ENVIRONMENT != "production" else None,
    redoc_url=None,
)

# CORS Configuration
# In production, FRONTEND_URL may be a single Vercel URL or comma-separated list of origins.
_allowed_origins: list[str] = []
for raw_origin in (settings.FRONTEND_URL or "").split(","):
    cleaned = raw_origin.strip().strip('"').strip("'").rstrip("/")
    if not cleaned:
        continue
    if not cleaned.startswith(("http://", "https://")):
        cleaned = f"https://{cleaned}"
    _allowed_origins.append(cleaned)

_allow_origin_regex: str | None = None
if settings.ENVIRONMENT == "production":
    # Always allow this project's Vercel production & preview deployments cleanly
    if "https://smarthire-ai-real.vercel.app" not in _allowed_origins:
        _allowed_origins.append("https://smarthire-ai-real.vercel.app")
    _allow_origin_regex = r"https://smarthire-ai-real(-[a-z0-9-]+)*\.vercel\.app"
else:
    # Development: allow all localhost/127.0.0.1 ports via regex
    _allow_origin_regex = r"http://(localhost|127\.0\.0\.1)(:\d+)?"

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    allow_origin_regex=_allow_origin_regex,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    return response

# Static file mount for publicly accessible uploads (e.g., user avatars)
# Note: Raw resume documents are served via protected authenticated endpoints (/resumes/{id}/download)
os.makedirs("uploads/resumes", exist_ok=True)
os.makedirs("uploads/avatars", exist_ok=True)

app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")


# Exception Handlers
@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "status_code": exc.status_code,
            "error": "HTTP Error",
            "detail": exc.detail,
        },
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={
            "success": False,
            "status_code": status.HTTP_422_UNPROCESSABLE_ENTITY,
            "error": "Validation Error",
            "detail": exc.errors(),
        },
    )


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled server exception: {exc}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "success": False,
            "status_code": status.HTTP_500_INTERNAL_SERVER_ERROR,
            "error": "Internal Server Error",
            "detail": "An internal server error occurred. Please try again later.",
        },
    )


# Health Check
@app.get("/health", tags=["Health"])
def health_check():
    """Health check endpoint verifying API and database connectivity."""
    db_status = "connected"
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
    except Exception:
        db_status = "unreachable"
    return {
        "status": "healthy" if db_status == "connected" else "degraded",
        "database": db_status,
        "service": "smarthire-ai-backend",
        "environment": settings.ENVIRONMENT,
        "ai_provider": "google-gemini" if (settings.GEMINI_API_KEY or "").strip() else "rule-based",
        "timestamp": datetime.utcnow().isoformat(),
    }


# Include all application routers
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(resumes.router)
app.include_router(analyzer.router)
app.include_router(jobs.router)
app.include_router(applications.router)
app.include_router(saved_jobs.router)
app.include_router(candidates.router)
app.include_router(notifications.router)
app.include_router(dashboard.router)
