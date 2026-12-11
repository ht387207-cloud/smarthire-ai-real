import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload
from app.database import get_db
from app.models.user import User, UserRole
from app.models.job import Job, JobStatus
from app.models.saved_job import SavedJob
from app.models.profile import Company
from app.schemas.job import JobListItem
from app.schemas.auth import MessageResponse
from app.services.auth_service import get_current_active_user

router = APIRouter(prefix="/saved-jobs", tags=["Saved Jobs"])


@router.post("/{job_id}", response_model=MessageResponse, status_code=status.HTTP_201_CREATED)
def save_job(
    job_id: uuid.UUID,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Save/bookmark a job posting for future reference."""
    job = db.execute(
        select(Job).where(Job.id == job_id, Job.status != JobStatus.deleted)
    ).scalar_one_or_none()

    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found.")

    existing = db.execute(
        select(SavedJob).where(SavedJob.user_id == current_user.id, SavedJob.job_id == job_id)
    ).scalar_one_or_none()

    if existing:
        return MessageResponse(message="Job is already bookmarked in your saved jobs list.")

    saved = SavedJob(user_id=current_user.id, job_id=job_id)
    db.add(saved)
    db.commit()

    return MessageResponse(message="Job successfully saved.")


@router.delete("/{job_id}", response_model=MessageResponse)
def unsave_job(
    job_id: uuid.UUID,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Remove a job bookmark from user's saved jobs list."""
    stmt = select(SavedJob).where(SavedJob.user_id == current_user.id, SavedJob.job_id == job_id)
    saved = db.execute(stmt).scalar_one_or_none()

    if not saved:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Saved job not found.")

    db.delete(saved)
    db.commit()

    return MessageResponse(message="Job removed from saved list.")


@router.get("/", response_model=List[JobListItem])
def list_saved_jobs(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Retrieve all bookmarked jobs for the authenticated user."""
    stmt = (
        select(SavedJob)
        .options(selectinload(SavedJob.job).selectinload(Job.company))
        .where(SavedJob.user_id == current_user.id)
        .order_by(SavedJob.saved_at.desc())
    )
    records = db.execute(stmt).scalars().all()

    items: List[JobListItem] = []
    for r in records:
        if r.job and r.job.status != JobStatus.deleted:
            j = r.job
            comp_name = j.company_name_override or (j.company.name if j.company else None)
            comp_logo = j.company.logo_url if j.company else None
            items.append(
                JobListItem(
                    id=j.id,
                    recruiter_id=j.recruiter_id,
                    company_id=j.company_id,
                    title=j.title,
                    company_name=comp_name,
                    company_logo=comp_logo,
                    location=j.location,
                    work_mode=j.work_mode,
                    employment_type=j.employment_type,
                    experience_level=j.experience_level,
                    salary_min=j.salary_min,
                    salary_max=j.salary_max,
                    salary_currency=j.salary_currency,
                    required_skills=j.required_skills or [],
                    status=j.status,
                    views_count=j.views_count,
                    posted_at=j.posted_at,
                    application_deadline=j.application_deadline,
                )
            )

    return items
