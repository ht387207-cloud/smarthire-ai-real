from datetime import datetime
from typing import Optional, List, Dict, Any
from uuid import UUID
from pydantic import BaseModel, Field
from app.models.application import ApplicationStatus
from app.schemas.job import JobListItem
from app.schemas.profile import JobSeekerProfileOut


class ApplicationCreate(BaseModel):
    job_id: UUID
    resume_id: Optional[UUID] = None
    cover_letter: Optional[str] = None


class ApplicationStatusUpdate(BaseModel):
    status: ApplicationStatus
    note: Optional[str] = None


class ApplicationStatusHistoryOut(BaseModel):
    id: UUID
    application_id: UUID
    old_status: Optional[str] = None
    new_status: str
    changed_by_user_id: Optional[UUID] = None
    note: Optional[str] = None
    changed_at: datetime

    model_config = {"from_attributes": True}


class RecruiterNoteCreate(BaseModel):
    note: str = Field(..., min_length=1)


class RecruiterNoteOut(BaseModel):
    id: UUID
    application_id: UUID
    recruiter_id: UUID
    note: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ApplicationOut(BaseModel):
    id: UUID
    job_id: UUID
    user_id: UUID
    resume_id: Optional[UUID] = None
    status: ApplicationStatus
    compatibility_score: Optional[float] = None
    cover_letter: Optional[str] = None
    applied_at: datetime
    updated_at: datetime
    status_history: List[ApplicationStatusHistoryOut] = []
    recruiter_notes: List[RecruiterNoteOut] = []

    model_config = {"from_attributes": True}


class ApplicationWithJob(ApplicationOut):
    job: Optional[JobListItem] = None
    candidate_profile: Optional[JobSeekerProfileOut] = None
    candidate_email: Optional[str] = None
