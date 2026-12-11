from datetime import datetime
from typing import List, Optional
import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, func
from sqlalchemy.orm import Session, selectinload
from app.database import get_db
from app.models.user import User, UserRole
from app.models.job import Job, JobStatus
from app.models.resume import Resume
from app.models.profile import JobSeekerProfile
from app.models.notification import Notification, NotificationType
from app.models.application import (
    Application,
    ApplicationStatus,
    ApplicationStatusHistory,
    RecruiterNote,
)
from app.schemas.application import (
    ApplicationCreate,
    ApplicationOut,
    ApplicationWithJob,
    ApplicationStatusUpdate,
    ApplicationStatusHistoryOut,
    RecruiterNoteCreate,
    RecruiterNoteOut,
)
from app.schemas.job import JobListItem
from app.schemas.profile import JobSeekerProfileOut
from app.schemas.auth import MessageResponse
from app.services.auth_service import get_current_active_user, require_role
from app.services.job_matcher import job_matcher

router = APIRouter(prefix="/applications", tags=["Applications"])


@router.post("/", response_model=ApplicationOut, status_code=status.HTTP_201_CREATED)
def apply_to_job(
    data: ApplicationCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Submit an application for a published job opening."""
    if current_user.role != UserRole.job_seeker:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only job seekers can apply for jobs.",
        )

    # Validate job
    job = db.execute(
        select(Job).where(Job.id == data.job_id, Job.status == JobStatus.published)
    ).scalar_one_or_none()

    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job opening is not available or has been closed.",
        )

    # Check for existing application
    existing_app = db.execute(
        select(Application).where(Application.job_id == data.job_id, Application.user_id == current_user.id)
    ).scalar_one_or_none()

    # Resolve resume
    resume: Optional[Resume] = None
    if data.resume_id:
        resume = db.execute(
            select(Resume).where(Resume.id == data.resume_id, Resume.user_id == current_user.id)
        ).scalar_one_or_none()
        if not resume:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Specified resume not found.")
    else:
        resume = db.execute(
            select(Resume).where(Resume.user_id == current_user.id, Resume.is_active == True)
        ).scalar_one_or_none()

    if not resume:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You must have an active resume uploaded to apply for this job.",
        )

    # Calculate match score
    seeker_profile = db.execute(
        select(JobSeekerProfile).where(JobSeekerProfile.user_id == current_user.id)
    ).scalar_one_or_none()
    match_result = job_matcher.calculate_match(seeker_profile, resume.extracted_text, job)

    if existing_app:
        if existing_app.status == ApplicationStatus.withdrawn:
            # Re-apply
            existing_app.status = ApplicationStatus.applied
            existing_app.resume_id = resume.id
            existing_app.cover_letter = data.cover_letter
            existing_app.compatibility_score = match_result.match_percentage
            existing_app.applied_at = datetime.utcnow()

            history = ApplicationStatusHistory(
                application_id=existing_app.id,
                old_status=ApplicationStatus.withdrawn.value,
                new_status=ApplicationStatus.applied.value,
                changed_by_user_id=current_user.id,
                note="Candidate re-applied after withdrawal.",
            )
            db.add(history)
            db.commit()
            db.refresh(existing_app)
            return ApplicationOut.model_validate(existing_app)
        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="You have already submitted an active application for this job.",
            )

    # Create new application
    new_app = Application(
        job_id=job.id,
        user_id=current_user.id,
        resume_id=resume.id,
        status=ApplicationStatus.applied,
        compatibility_score=match_result.match_percentage,
        cover_letter=data.cover_letter,
        applied_at=datetime.utcnow(),
    )
    db.add(new_app)
    db.flush()

    # Initial history log
    history = ApplicationStatusHistory(
        application_id=new_app.id,
        old_status=None,
        new_status=ApplicationStatus.applied.value,
        changed_by_user_id=current_user.id,
        note="Application successfully submitted by candidate.",
    )
    db.add(history)

    # Recruiter notification
    notif = Notification(
        user_id=job.recruiter_id,
        type=NotificationType.application_status_change,
        title="New Application Received",
        message=f"A new candidate applied for '{job.title}'.",
        related_job_id=job.id,
        related_application_id=new_app.id,
    )
    db.add(notif)

    db.commit()
    db.refresh(new_app)

    return ApplicationOut.model_validate(new_app)


@router.get("/", response_model=List[ApplicationWithJob])
def list_my_applications(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Retrieve all job applications submitted by the logged-in candidate."""
    stmt = (
        select(Application)
        .options(
            selectinload(Application.job).selectinload(Job.company),
            selectinload(Application.status_history),
            selectinload(Application.recruiter_notes),
        )
        .where(Application.user_id == current_user.id)
        .order_by(Application.applied_at.desc())
    )
    apps = db.execute(stmt).scalars().all()

    result: List[ApplicationWithJob] = []
    for a in apps:
        app_dict = ApplicationWithJob.model_validate(a)
        if a.job:
            comp_name = a.job.company_name_override or (a.job.company.name if a.job.company else None)
            comp_logo = a.job.company.logo_url if a.job.company else None
            app_dict.job = JobListItem(
                id=a.job.id,
                recruiter_id=a.job.recruiter_id,
                company_id=a.job.company_id,
                title=a.job.title,
                company_name=comp_name,
                company_logo=comp_logo,
                location=a.job.location,
                work_mode=a.job.work_mode,
                employment_type=a.job.employment_type,
                experience_level=a.job.experience_level,
                salary_min=a.job.salary_min,
                salary_max=a.job.salary_max,
                salary_currency=a.job.salary_currency,
                required_skills=a.job.required_skills or [],
                status=a.job.status,
                views_count=a.job.views_count,
                posted_at=a.job.posted_at,
                application_deadline=a.job.application_deadline,
                match_percentage=a.compatibility_score,
            )
        result.append(app_dict)

    return result


@router.get("/job/{job_id}", response_model=List[ApplicationWithJob])
def list_job_applications(
    job_id: uuid.UUID,
    current_user: User = Depends(require_role(UserRole.recruiter, UserRole.admin)),
    db: Session = Depends(get_db),
):
    """List all candidate applications submitted for a job (recruiter owner or admin only)."""
    job = db.execute(select(Job).where(Job.id == job_id)).scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found.")

    if job.recruiter_id != current_user.id and current_user.role != UserRole.admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    stmt = (
        select(Application)
        .options(
            selectinload(Application.user).selectinload(User.job_seeker_profile),
            selectinload(Application.status_history),
            selectinload(Application.recruiter_notes),
        )
        .where(Application.job_id == job_id)
        .order_by(func.coalesce(Application.compatibility_score, -1).desc(), Application.applied_at.desc())
    )
    apps = db.execute(stmt).scalars().all()

    result: List[ApplicationWithJob] = []
    for a in apps:
        app_item = ApplicationWithJob.model_validate(a)
        app_item.candidate_email = a.user.email if a.user else None
        if a.user and a.user.job_seeker_profile:
            app_item.candidate_profile = JobSeekerProfileOut.model_validate(a.user.job_seeker_profile)
        result.append(app_item)

    return result


@router.get("/{application_id}", response_model=ApplicationWithJob)
def get_application_detail(
    application_id: uuid.UUID,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Retrieve full application details, history, and notes."""
    stmt = (
        select(Application)
        .options(
            selectinload(Application.job).selectinload(Job.company),
            selectinload(Application.user).selectinload(User.job_seeker_profile),
            selectinload(Application.status_history),
            selectinload(Application.recruiter_notes),
        )
        .where(Application.id == application_id)
    )
    app_record = db.execute(stmt).scalar_one_or_none()

    if not app_record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found.")

    is_owner = app_record.user_id == current_user.id
    is_recruiter = app_record.job and app_record.job.recruiter_id == current_user.id
    if not is_owner and not is_recruiter and current_user.role != UserRole.admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    app_out = ApplicationWithJob.model_validate(app_record)
    app_out.candidate_email = app_record.user.email if app_record.user else None
    if app_record.user and app_record.user.job_seeker_profile:
        app_out.candidate_profile = JobSeekerProfileOut.model_validate(app_record.user.job_seeker_profile)

    return app_out


@router.put("/{application_id}/withdraw", response_model=ApplicationOut)
def withdraw_application(
    application_id: uuid.UUID,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Withdraw an active application (candidate only)."""
    stmt = select(Application).where(Application.id == application_id, Application.user_id == current_user.id)
    app_record = db.execute(stmt).scalar_one_or_none()

    if not app_record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found.")

    old_status = app_record.status.value
    app_record.status = ApplicationStatus.withdrawn

    history = ApplicationStatusHistory(
        application_id=app_record.id,
        old_status=old_status,
        new_status=ApplicationStatus.withdrawn.value,
        changed_by_user_id=current_user.id,
        note="Application withdrawn by candidate.",
    )
    db.add(history)
    db.commit()
    db.refresh(app_record)

    return ApplicationOut.model_validate(app_record)


@router.put("/{application_id}/status", response_model=ApplicationOut)
def update_application_status(
    application_id: uuid.UUID,
    data: ApplicationStatusUpdate,
    current_user: User = Depends(require_role(UserRole.recruiter, UserRole.admin)),
    db: Session = Depends(get_db),
):
    """Advance or update candidate application status in the recruitment pipeline."""
    stmt = (
        select(Application)
        .options(selectinload(Application.job))
        .where(Application.id == application_id)
    )
    app_record = db.execute(stmt).scalar_one_or_none()

    if not app_record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found.")

    if app_record.job.recruiter_id != current_user.id and current_user.role != UserRole.admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    old_status = app_record.status.value
    app_record.status = data.status

    # Record history
    history = ApplicationStatusHistory(
        application_id=app_record.id,
        old_status=old_status,
        new_status=data.status.value,
        changed_by_user_id=current_user.id,
        note=data.note or f"Status transitioned to {data.status.value.replace('_', ' ').title()}",
    )
    db.add(history)

    # Notify applicant
    readable_status = data.status.value.replace("_", " ").title()
    notif = Notification(
        user_id=app_record.user_id,
        type=NotificationType.application_status_change,
        title=f"Application Update: {readable_status}",
        message=f"Your application status for '{app_record.job.title}' was changed to '{readable_status}'.",
        related_job_id=app_record.job_id,
        related_application_id=app_record.id,
    )
    db.add(notif)

    db.commit()
    db.refresh(app_record)

    return ApplicationOut.model_validate(app_record)


@router.post("/{application_id}/notes", response_model=RecruiterNoteOut, status_code=status.HTTP_201_CREATED)
def add_recruiter_note(
    application_id: uuid.UUID,
    data: RecruiterNoteCreate,
    current_user: User = Depends(require_role(UserRole.recruiter, UserRole.admin)),
    db: Session = Depends(get_db),
):
    """Add a private interview or evaluation note to an application (recruiter only)."""
    stmt = (
        select(Application)
        .options(selectinload(Application.job))
        .where(Application.id == application_id)
    )
    app_record = db.execute(stmt).scalar_one_or_none()

    if not app_record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found.")

    if app_record.job.recruiter_id != current_user.id and current_user.role != UserRole.admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    note = RecruiterNote(
        application_id=app_record.id,
        recruiter_id=current_user.id,
        note=data.note.strip(),
    )
    db.add(note)
    db.commit()
    db.refresh(note)

    return RecruiterNoteOut.model_validate(note)


@router.get("/{application_id}/notes", response_model=List[RecruiterNoteOut])
def get_recruiter_notes(
    application_id: uuid.UUID,
    current_user: User = Depends(require_role(UserRole.recruiter, UserRole.admin)),
    db: Session = Depends(get_db),
):
    """Retrieve all internal recruiter notes recorded for this application."""
    stmt = (
        select(Application)
        .options(selectinload(Application.job))
        .where(Application.id == application_id)
    )
    app_record = db.execute(stmt).scalar_one_or_none()

    if not app_record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found.")

    if app_record.job.recruiter_id != current_user.id and current_user.role != UserRole.admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    notes_stmt = (
        select(RecruiterNote)
        .where(RecruiterNote.application_id == application_id)
        .order_by(RecruiterNote.created_at.desc())
    )
    notes = db.execute(notes_stmt).scalars().all()
    return [RecruiterNoteOut.model_validate(n) for n in notes]


@router.get("/{application_id}/history", response_model=List[ApplicationStatusHistoryOut])
def get_application_history(
    application_id: uuid.UUID,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Retrieve full chronological status progression history for an application."""
    stmt = (
        select(Application)
        .options(selectinload(Application.job))
        .where(Application.id == application_id)
    )
    app_record = db.execute(stmt).scalar_one_or_none()

    if not app_record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found.")

    is_owner = app_record.user_id == current_user.id
    is_recruiter = app_record.job and app_record.job.recruiter_id == current_user.id
    if not is_owner and not is_recruiter and current_user.role != UserRole.admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    history_stmt = (
        select(ApplicationStatusHistory)
        .where(ApplicationStatusHistory.application_id == application_id)
        .order_by(ApplicationStatusHistory.changed_at.asc())
    )
    histories = db.execute(history_stmt).scalars().all()
    return [ApplicationStatusHistoryOut.model_validate(h) for h in histories]
