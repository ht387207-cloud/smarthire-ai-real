from typing import Optional, List
import uuid
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, or_, func, cast, String
from sqlalchemy.orm import Session, selectinload
from app.database import get_db
from app.models.user import User, UserRole
from app.models.job import Job
from app.models.profile import JobSeekerProfile
from app.models.application import Application, ApplicationStatus
from app.schemas.application import ApplicationWithJob
from app.schemas.profile import JobSeekerProfileOut
from app.schemas.job import JobListItem
from app.services.auth_service import require_role

router = APIRouter(prefix="/candidates", tags=["Candidates (Recruiter)"])


@router.get("/job/{job_id}", response_model=List[ApplicationWithJob])
def list_candidates_for_job(
    job_id: uuid.UUID,
    status_filter: Optional[ApplicationStatus] = Query(None, alias="status"),
    min_score: Optional[float] = Query(None, ge=0.0, le=100.0),
    sort_by: str = Query("score", pattern="^(score|date)$"),
    current_user: User = Depends(require_role(UserRole.recruiter, UserRole.admin)),
    db: Session = Depends(get_db),
):
    """List and filter candidate applicants for a specific job."""
    job = db.execute(select(Job).where(Job.id == job_id)).scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job opening not found.")

    if job.recruiter_id != current_user.id and current_user.role != UserRole.admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    query = (
        select(Application)
        .options(
            selectinload(Application.user).selectinload(User.job_seeker_profile),
            selectinload(Application.job).selectinload(Job.company),
            selectinload(Application.status_history),
            selectinload(Application.recruiter_notes),
        )
        .where(Application.job_id == job_id)
    )

    if status_filter:
        query = query.where(Application.status == status_filter)

    if min_score is not None:
        query = query.where(Application.compatibility_score >= min_score)

    if sort_by == "score":
        query = query.order_by(func.coalesce(Application.compatibility_score, -1).desc())
    else:
        query = query.order_by(Application.applied_at.desc())

    apps = db.execute(query).scalars().all()

    items: List[ApplicationWithJob] = []
    for a in apps:
        item = ApplicationWithJob.model_validate(a)
        item.candidate_email = a.user.email if a.user else None
        if a.user and a.user.job_seeker_profile:
            item.candidate_profile = JobSeekerProfileOut.model_validate(a.user.job_seeker_profile)
        items.append(item)

    return items


@router.get("/search", response_model=List[ApplicationWithJob])
def search_candidates(
    q: Optional[str] = Query(None, description="Search by name, headline, or skills"),
    job_id: Optional[uuid.UUID] = None,
    status_filter: Optional[ApplicationStatus] = Query(None, alias="status"),
    min_score: Optional[float] = Query(None, ge=0.0, le=100.0),
    current_user: User = Depends(require_role(UserRole.recruiter, UserRole.admin)),
    db: Session = Depends(get_db),
):
    """Search candidate applicant talent pool across recruiter's posted jobs."""
    query = (
        select(Application)
        .join(Job, Application.job_id == Job.id)
        .join(User, Application.user_id == User.id)
        .outerjoin(JobSeekerProfile, User.id == JobSeekerProfile.user_id)
        .options(
            selectinload(Application.user).selectinload(User.job_seeker_profile),
            selectinload(Application.job).selectinload(Job.company),
            selectinload(Application.status_history),
            selectinload(Application.recruiter_notes),
        )
        .where(Job.recruiter_id == current_user.id)
    )

    if job_id:
        query = query.where(Application.job_id == job_id)

    if status_filter:
        query = query.where(Application.status == status_filter)

    if min_score is not None:
        query = query.where(Application.compatibility_score >= min_score)

    if q:
        search_term = f"%{q.strip()}%"
        query = query.where(
            or_(
                JobSeekerProfile.full_name.ilike(search_term),
                JobSeekerProfile.headline.ilike(search_term),
                JobSeekerProfile.desired_job_title.ilike(search_term),
                cast(JobSeekerProfile.skills, String).ilike(search_term),
            )
        )

    query = query.order_by(func.coalesce(Application.compatibility_score, -1).desc())
    apps = db.execute(query).scalars().all()

    items: List[ApplicationWithJob] = []
    for a in apps:
        item = ApplicationWithJob.model_validate(a)
        item.candidate_email = a.user.email if a.user else None
        if a.user and a.user.job_seeker_profile:
            item.candidate_profile = JobSeekerProfileOut.model_validate(a.user.job_seeker_profile)
        items.append(item)

    return items


@router.get("/{application_id}", response_model=ApplicationWithJob)
def get_candidate_application(
    application_id: uuid.UUID,
    current_user: User = Depends(require_role(UserRole.recruiter, UserRole.admin)),
    db: Session = Depends(get_db),
):
    """Retrieve detailed candidate applicant file."""
    stmt = (
        select(Application)
        .options(
            selectinload(Application.user).selectinload(User.job_seeker_profile),
            selectinload(Application.job).selectinload(Job.company),
            selectinload(Application.status_history),
            selectinload(Application.recruiter_notes),
        )
        .where(Application.id == application_id)
    )
    a = db.execute(stmt).scalar_one_or_none()

    if not a:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Candidate application not found.")

    if a.job.recruiter_id != current_user.id and current_user.role != UserRole.admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    item = ApplicationWithJob.model_validate(a)
    item.candidate_email = a.user.email if a.user else None
    if a.user and a.user.job_seeker_profile:
        item.candidate_profile = JobSeekerProfileOut.model_validate(a.user.job_seeker_profile)

    return item
