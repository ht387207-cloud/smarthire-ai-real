from datetime import datetime, date
import math
from typing import Optional, List, Dict, Any
import uuid
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, func, or_, and_, desc, cast, String
from sqlalchemy.orm import Session, selectinload
from app.database import get_db
from app.models.user import User, UserRole
from app.models.job import Job, JobSkill, JobStatus, EmploymentType, WorkMode, ExperienceLevel
from app.models.profile import Company, JobSeekerProfile, RecruiterProfile
from app.models.resume import Resume
from app.models.application import Application
from app.schemas.job import (
    JobCreate,
    JobUpdate,
    JobOut,
    JobListItem,
    JobListResponse,
    JobSkillSchema,
)
from app.schemas.auth import MessageResponse
from app.services.auth_service import get_current_active_user, require_role, oauth2_scheme, decode_token
from app.services.job_matcher import job_matcher
from app.services.llm_helper import explain_job_match_with_gemini

router = APIRouter(prefix="/jobs", tags=["Jobs"])


def _get_optional_user(token: Optional[str] = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> Optional[User]:
    """Helper to retrieve user if Bearer token is provided, without throwing 401 if missing."""
    if not token:
        return None
    try:
        payload = decode_token(token)
        user_id_str = payload.get("sub")
        if user_id_str:
            return db.execute(select(User).where(User.id == uuid.UUID(user_id_str))).scalar_one_or_none()
    except Exception:
        pass
    return None


@router.get("/", response_model=JobListResponse)
def list_jobs(
    title: Optional[str] = None,
    skills: Optional[str] = None,
    location: Optional[str] = None,
    work_mode: Optional[WorkMode] = None,
    employment_type: Optional[EmploymentType] = None,
    experience_level: Optional[ExperienceLevel] = None,
    salary_min: Optional[int] = None,
    salary_max: Optional[int] = None,
    company: Optional[str] = None,
    sort_by: str = Query("recent", pattern="^(recent|latest|best_match|salary|deadline|match)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(_get_optional_user),
):
    """Search and filter published job openings with pagination."""
    query = (
        select(Job)
        .options(selectinload(Job.company), selectinload(Job.skills))
        .where(Job.status == JobStatus.published)
    )

    if title:
        query = query.where(Job.title.ilike(f"%{title}%"))

    if location:
        query = query.where(Job.location.ilike(f"%{location}%"))

    if work_mode:
        query = query.where(Job.work_mode == work_mode)

    if employment_type:
        query = query.where(Job.employment_type == employment_type)

    if experience_level:
        query = query.where(Job.experience_level == experience_level)

    if salary_min is not None:
        query = query.where(or_(Job.salary_min >= salary_min, Job.salary_max >= salary_min))

    if salary_max is not None:
        query = query.where(Job.salary_min <= salary_max)

    if company:
        query = query.outerjoin(Company, Job.company_id == Company.id).where(
            or_(
                Job.company_name_override.ilike(f"%{company}%"),
                Company.name.ilike(f"%{company}%"),
            )
        )

    # Optional skills filter
    if skills:
        skill_terms = [s.strip().lower() for s in skills.split(",") if s.strip()]
        for st in skill_terms:
            query = query.where(
                or_(
                    cast(Job.required_skills, String).ilike(f"%{st}%"),
                    cast(Job.preferred_skills, String).ilike(f"%{st}%"),
                )
            )

    all_matching_jobs = db.execute(query).scalars().all()
    total = len(all_matching_jobs)

    # Calculate match percentage ONLY if seeker has a validated active resume
    matches_dict: Dict[uuid.UUID, float] = {}
    if current_user and current_user.role == UserRole.job_seeker:
        active_resume = db.execute(
            select(Resume).where(
                Resume.user_id == current_user.id,
                Resume.is_active == True,
                Resume.is_validated == True,
            )
        ).scalar_one_or_none()

        if active_resume and active_resume.extracted_text:
            seeker_profile = db.execute(
                select(JobSeekerProfile).where(JobSeekerProfile.user_id == current_user.id)
            ).scalar_one_or_none()
            for j in all_matching_jobs:
                m = job_matcher.calculate_match(seeker_profile, active_resume.extracted_text, j)
                matches_dict[j.id] = m.match_percentage

    # Sort
    sorted_jobs = job_matcher.sort_jobs(all_matching_jobs, sort_by=sort_by, matches_dict=matches_dict)

    # Paginate
    offset = (page - 1) * page_size
    paged_jobs = sorted_jobs[offset : offset + page_size]
    pages = math.ceil(total / page_size) if total > 0 else 1

    items: List[JobListItem] = []
    for j in paged_jobs:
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
                match_percentage=matches_dict.get(j.id),
            )
        )

    return JobListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        pages=pages,
    )


@router.get("/recommended", response_model=List[JobListItem])
def get_recommended_jobs(
    limit: int = Query(20, ge=1, le=50),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Retrieve top AI-recommended job openings tailored for the current job seeker."""
    if current_user.role != UserRole.job_seeker:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Job recommendations are only available for job seekers.",
        )

    active_resume = db.execute(
        select(Resume).where(
            Resume.user_id == current_user.id,
            Resume.is_active == True,
            Resume.is_validated == True,
        )
    ).scalar_one_or_none()

    # Do not recommend jobs until the seeker uploads a valid resume
    if not active_resume or not active_resume.extracted_text:
        return []

    seeker_profile = db.execute(
        select(JobSeekerProfile).where(JobSeekerProfile.user_id == current_user.id)
    ).scalar_one_or_none()

    resume_text = active_resume.extracted_text

    jobs_stmt = (
        select(Job)
        .options(selectinload(Job.company), selectinload(Job.skills))
        .where(Job.status == JobStatus.published)
    )
    published_jobs = db.execute(jobs_stmt).scalars().all()

    recommendations = job_matcher.recommend_jobs(
        seeker_profile=seeker_profile,
        resume_text=resume_text,
        jobs_list=published_jobs,
        limit=limit,
    )

    items: List[JobListItem] = []
    for match in recommendations:
        j = match.job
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
                match_percentage=match.match_percentage,
            )
        )

    return items


@router.get("/my-jobs", response_model=List[JobOut])
def get_recruiter_jobs(
    current_user: User = Depends(require_role(UserRole.recruiter, UserRole.admin)),
    db: Session = Depends(get_db),
):
    """List all jobs created by the authenticated recruiter."""
    stmt = (
        select(Job)
        .options(selectinload(Job.company), selectinload(Job.skills))
        .where(Job.recruiter_id == current_user.id, Job.status != JobStatus.deleted)
        .order_by(Job.posted_at.desc())
    )
    jobs = db.execute(stmt).scalars().all()

    res: List[JobOut] = []
    for j in jobs:
        # Count applications
        app_count = db.execute(
            select(func.count(Application.id)).where(Application.job_id == j.id)
        ).scalar() or 0

        job_out = JobOut.model_validate(j)
        job_out.applications_count = app_count
        res.append(job_out)

    return res


@router.get("/{job_id}", response_model=JobOut)
def get_job_detail(
    job_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(_get_optional_user),
):
    """Retrieve full job details and record an incremented view."""
    stmt = (
        select(Job)
        .options(selectinload(Job.company), selectinload(Job.skills))
        .where(Job.id == job_id, Job.status != JobStatus.deleted)
    )
    job = db.execute(stmt).scalar_one_or_none()

    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found.")

    job.views_count += 1
    db.commit()
    db.refresh(job)

    job_out = JobOut.model_validate(job)

    # Compute personalized match if seeker
    if current_user and current_user.role == UserRole.job_seeker:
        seeker_profile = db.execute(
            select(JobSeekerProfile).where(JobSeekerProfile.user_id == current_user.id)
        ).scalar_one_or_none()

        active_resume = db.execute(
            select(Resume).where(Resume.user_id == current_user.id, Resume.is_active == True)
        ).scalar_one_or_none()

        resume_text = active_resume.extracted_text if active_resume else None
        match_result = job_matcher.calculate_match(seeker_profile, resume_text, job)
        job_out.match_percentage = match_result.match_percentage
        explanation = match_result.explanation
        ai_insight = explain_job_match_with_gemini(
            job_title=job.title,
            job_description=job.description or "",
            matching_skills=match_result.matching_skills,
            missing_skills=match_result.missing_skills,
            match_percentage=match_result.match_percentage,
            resume_text=resume_text,
        )
        if ai_insight and ai_insight.get("explanation"):
            explanation = ai_insight["explanation"]

        job_out.match_details = {
            "matching_skills": match_result.matching_skills,
            "missing_skills": match_result.missing_skills,
            "explanation": explanation,
            "component_scores": match_result.component_scores,
            "top_strengths": ai_insight.get("top_strengths", []) if ai_insight else match_result.matching_skills[:4],
            "skill_gaps": ai_insight.get("skill_gaps", []) if ai_insight else match_result.missing_skills[:4],
        }

    return job_out


@router.post("/", response_model=JobOut, status_code=status.HTTP_201_CREATED)
def create_job(
    data: JobCreate,
    current_user: User = Depends(require_role(UserRole.recruiter, UserRole.admin)),
    db: Session = Depends(get_db),
):
    """Create a new job posting (recruiter only)."""
    # Resolve company if not directly passed
    company_id = data.company_id
    if not company_id:
        r_profile = db.execute(
            select(RecruiterProfile).where(RecruiterProfile.user_id == current_user.id)
        ).scalar_one_or_none()
        if r_profile and r_profile.company_id:
            company_id = r_profile.company_id

    new_job = Job(
        recruiter_id=current_user.id,
        company_id=company_id,
        title=data.title.strip(),
        company_name_override=data.company_name_override,
        description=data.description.strip(),
        responsibilities=data.responsibilities,
        required_skills=data.required_skills,
        preferred_skills=data.preferred_skills,
        min_qualifications=data.min_qualifications,
        experience_level=data.experience_level,
        min_experience_years=data.min_experience_years,
        max_experience_years=data.max_experience_years,
        location=data.location,
        work_mode=data.work_mode,
        employment_type=data.employment_type,
        salary_min=data.salary_min,
        salary_max=data.salary_max,
        salary_currency=data.salary_currency,
        application_deadline=data.application_deadline,
        vacancies=data.vacancies,
        status=data.status,
    )
    db.add(new_job)
    db.flush()

    for s in data.required_skills:
        db.add(JobSkill(job_id=new_job.id, skill_name=s, is_required=True))

    for s in data.preferred_skills:
        db.add(JobSkill(job_id=new_job.id, skill_name=s, is_required=False))

    db.commit()
    db.refresh(new_job)

    stmt = select(Job).options(selectinload(Job.company), selectinload(Job.skills)).where(Job.id == new_job.id)
    refreshed_job = db.execute(stmt).scalar_one()
    return JobOut.model_validate(refreshed_job)


@router.put("/{job_id}", response_model=JobOut)
def update_job(
    job_id: uuid.UUID,
    data: JobUpdate,
    current_user: User = Depends(require_role(UserRole.recruiter, UserRole.admin)),
    db: Session = Depends(get_db),
):
    """Update an existing job posting (owner or admin only)."""
    stmt = (
        select(Job)
        .options(selectinload(Job.company), selectinload(Job.skills))
        .where(Job.id == job_id, Job.status != JobStatus.deleted)
    )
    job = db.execute(stmt).scalar_one_or_none()

    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found.")

    if job.recruiter_id != current_user.id and current_user.role != UserRole.admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    update_dict = data.model_dump(exclude_unset=True)
    for field, val in update_dict.items():
        if field == "required_skills" and val is not None:
            job.required_skills = val
            db.query(JobSkill).filter(JobSkill.job_id == job.id, JobSkill.is_required == True).delete()
            for s in val:
                db.add(JobSkill(job_id=job.id, skill_name=s, is_required=True))
        elif field == "preferred_skills" and val is not None:
            job.preferred_skills = val
            db.query(JobSkill).filter(JobSkill.job_id == job.id, JobSkill.is_required == False).delete()
            for s in val:
                db.add(JobSkill(job_id=job.id, skill_name=s, is_required=False))
        else:
            setattr(job, field, val)

    db.commit()
    db.refresh(job)
    return JobOut.model_validate(job)


@router.delete("/{job_id}", response_model=MessageResponse)
def delete_job(
    job_id: uuid.UUID,
    current_user: User = Depends(require_role(UserRole.recruiter, UserRole.admin)),
    db: Session = Depends(get_db),
):
    """Soft delete a job posting."""
    stmt = select(Job).where(Job.id == job_id, Job.status != JobStatus.deleted)
    job = db.execute(stmt).scalar_one_or_none()

    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found.")

    if job.recruiter_id != current_user.id and current_user.role != UserRole.admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    job.status = JobStatus.deleted
    db.commit()

    return MessageResponse(message="Job successfully deleted.")


@router.post("/{job_id}/publish", response_model=JobOut)
def publish_job(
    job_id: uuid.UUID,
    current_user: User = Depends(require_role(UserRole.recruiter, UserRole.admin)),
    db: Session = Depends(get_db),
):
    """Publish a draft job to make it live and searchable."""
    stmt = (
        select(Job)
        .options(selectinload(Job.company), selectinload(Job.skills))
        .where(Job.id == job_id, Job.status != JobStatus.deleted)
    )
    job = db.execute(stmt).scalar_one_or_none()

    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found.")

    if job.recruiter_id != current_user.id and current_user.role != UserRole.admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    job.status = JobStatus.published
    job.posted_at = datetime.utcnow()
    db.commit()
    db.refresh(job)

    return JobOut.model_validate(job)


@router.post("/{job_id}/close", response_model=JobOut)
def close_job(
    job_id: uuid.UUID,
    current_user: User = Depends(require_role(UserRole.recruiter, UserRole.admin)),
    db: Session = Depends(get_db),
):
    """Close a job posting to stop receiving new applications."""
    stmt = (
        select(Job)
        .options(selectinload(Job.company), selectinload(Job.skills))
        .where(Job.id == job_id, Job.status != JobStatus.deleted)
    )
    job = db.execute(stmt).scalar_one_or_none()

    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found.")

    if job.recruiter_id != current_user.id and current_user.role != UserRole.admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    job.status = JobStatus.closed
    job.closed_at = datetime.utcnow()
    db.commit()
    db.refresh(job)

    return JobOut.model_validate(job)


@router.post("/{job_id}/apply", status_code=status.HTTP_201_CREATED)
def apply_via_job_route(
    job_id: uuid.UUID,
    payload: Dict[str, Any],
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Alias for POST /applications/ supporting /jobs/{job_id}/apply."""
    from app.routers.applications import apply_to_job
    from app.schemas.application import ApplicationCreate

    raw_resume_id = payload.get("resume_id")
    app_payload = ApplicationCreate(
        job_id=job_id,
        resume_id=uuid.UUID(str(raw_resume_id)) if raw_resume_id else None,
        cover_letter=payload.get("cover_letter"),
    )
    return apply_to_job(data=app_payload, current_user=current_user, db=db)
