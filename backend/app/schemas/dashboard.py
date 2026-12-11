from typing import Optional, List, Dict, Any
from pydantic import BaseModel


class SeekerDashboardStats(BaseModel):
    total_applications: int = 0
    active_applications: int = 0
    interviews_scheduled: int = 0
    offers_received: int = 0
    saved_jobs_count: int = 0
    latest_resume_score: Optional[float] = None
    has_active_resume: bool = False
    profile_completion_pct: int = 0
    recommended_jobs_count: int = 0


class RecruiterDashboardStats(BaseModel):
    total_jobs: int = 0
    active_jobs: int = 0
    total_applications: int = 0
    shortlisted_candidates: int = 0
    interviews_scheduled: int = 0
    hires_count: int = 0


class SeekerChartsData(BaseModel):
    applications_over_time: List[Dict[str, Any]] = []
    score_history: List[Dict[str, Any]] = []
    status_distribution: Dict[str, int] = {}


class RecruiterChartsData(BaseModel):
    applications_over_time: List[Dict[str, Any]] = []
    job_status_distribution: Dict[str, int] = {}
    pipeline_distribution: Dict[str, int] = {}
