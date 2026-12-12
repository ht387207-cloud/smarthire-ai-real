from datetime import datetime, timedelta
from typing import Dict, Any, List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, func, and_
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User, UserRole
from app.models.job import Job, JobStatus
from app.models.application import Application, ApplicationStatus
from app.models.saved_job import SavedJob
from app.models.resume import Resume, ResumeAnalysis
from app.models.profile import JobSeekerProfile
from app.schemas.dashboard import (
    SeekerDashboardStats,
    RecruiterDashboardStats,
    SeekerChartsData,
    RecruiterChartsData,
)
from app.services.auth_service import get_current_active_user, require_role

router = APIRouter(prefix="/dashboard", tags=["Dashboard & Metrics"])


@router.get("/seeker", response_model=SeekerDashboardStats)
def get_seeker_dashboard_stats(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Retrieve summarized dashboard metrics for a job seeker."""
    if current_user.role != UserRole.job_seeker and current_user.role != UserRole.admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    apps = db.execute(
        select(Application).where(Application.user_id == current_user.id)
    ).scalars().all()

    total_apps = len(apps)
    active_statuses = {
        ApplicationStatus.applied,
        ApplicationStatus.under_review,
        ApplicationStatus.shortlisted,
        ApplicationStatus.interview_scheduled,
    }
    active_apps = sum(1 for a in apps if a.status in active_statuses)
    interviews = sum(1 for a in apps if a.status == ApplicationStatus.interview_scheduled)
    offers = sum(1 for a in apps if a.status in (ApplicationStatus.offered, ApplicationStatus.hired))

    saved_count = db.execute(
        select(func.count(SavedJob.id)).where(SavedJob.user_id == current_user.id)
    ).scalar() or 0

    # Latest ATS score
    latest_analysis = db.execute(
        select(ResumeAnalysis)
        .join(Resume, ResumeAnalysis.resume_id == Resume.id)
        .where(Resume.user_id == current_user.id)
        .order_by(ResumeAnalysis.created_at.desc())
    ).scalars().first()

    latest_score = latest_analysis.total_score if latest_analysis else None

    # Check active validated resume
    has_active_res = db.execute(
        select(Resume).where(
            Resume.user_id == current_user.id,
            Resume.is_active == True,
            Resume.is_validated == True,
        )
    ).scalar_one_or_none() is not None

    # Profile completion
    seeker_profile = db.execute(
        select(JobSeekerProfile).where(JobSeekerProfile.user_id == current_user.id)
    ).scalar_one_or_none()
    profile_completion = seeker_profile.profile_completion_pct if seeker_profile else 0

    # Only count recommended jobs once the seeker has uploaded an active resume
    rec_count = (
        db.execute(select(func.count(Job.id)).where(Job.status == JobStatus.published)).scalar() or 0
        if has_active_res
        else 0
    )

    return SeekerDashboardStats(
        total_applications=total_apps,
        active_applications=active_apps,
        interviews_scheduled=interviews,
        offers_received=offers,
        saved_jobs_count=saved_count,
        latest_resume_score=latest_score,
        has_active_resume=has_active_res,
        profile_completion_pct=profile_completion,
        recommended_jobs_count=rec_count,
    )


@router.get("/recruiter", response_model=RecruiterDashboardStats)
def get_recruiter_dashboard_stats(
    current_user: User = Depends(require_role(UserRole.recruiter, UserRole.admin)),
    db: Session = Depends(get_db),
):
    """Retrieve summarized hiring pipeline metrics for a recruiter."""
    # Jobs
    jobs = db.execute(
        select(Job).where(Job.recruiter_id == current_user.id, Job.status != JobStatus.deleted)
    ).scalars().all()

    total_jobs = len(jobs)
    active_jobs = sum(1 for j in jobs if j.status == JobStatus.published)

    # Applications
    apps = db.execute(
        select(Application).join(Job, Application.job_id == Job.id).where(Job.recruiter_id == current_user.id)
    ).scalars().all()

    total_apps = len(apps)
    shortlisted = sum(1 for a in apps if a.status == ApplicationStatus.shortlisted)
    interviews = sum(1 for a in apps if a.status == ApplicationStatus.interview_scheduled)
    hires = sum(1 for a in apps if a.status == ApplicationStatus.hired)

    return RecruiterDashboardStats(
        total_jobs=total_jobs,
        active_jobs=active_jobs,
        total_applications=total_apps,
        shortlisted_candidates=shortlisted,
        interviews_scheduled=interviews,
        hires_count=hires,
    )


@router.get("/seeker/charts", response_model=SeekerChartsData)
def get_seeker_charts_data(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Provide historical and distribution chart data for job seeker dashboard."""
    apps = db.execute(
        select(Application).where(Application.user_id == current_user.id).order_by(Application.applied_at.asc())
    ).scalars().all()

    # Timeline aggregation
    date_counts: Dict[str, int] = {}
    status_counts: Dict[str, int] = {}

    for a in apps:
        month_key = a.applied_at.strftime("%b %Y")
        date_counts[month_key] = date_counts.get(month_key, 0) + 1

        st_val = a.status.value.replace("_", " ").title()
        status_counts[st_val] = status_counts.get(st_val, 0) + 1

    timeline_data = [{"date": k, "count": v} for k, v in date_counts.items()]

    # Score history
    analyses = db.execute(
        select(ResumeAnalysis)
        .join(Resume, ResumeAnalysis.resume_id == Resume.id)
        .where(Resume.user_id == current_user.id)
        .order_by(ResumeAnalysis.created_at.asc())
    ).scalars().all()

    score_data = [
        {"date": a.created_at.strftime("%m/%d"), "score": a.total_score}
        for a in analyses[:15]
    ]

    return SeekerChartsData(
        applications_over_time=timeline_data,
        score_history=score_data,
        status_distribution=status_counts,
    )


@router.get("/recruiter/charts", response_model=RecruiterChartsData)
def get_recruiter_charts_data(
    current_user: User = Depends(require_role(UserRole.recruiter, UserRole.admin)),
    db: Session = Depends(get_db),
):
    """Provide recruitment funnel and pipeline status charts for recruiter dashboard."""
    jobs = db.execute(
        select(Job).where(Job.recruiter_id == current_user.id, Job.status != JobStatus.deleted)
    ).scalars().all()

    job_status_counts: Dict[str, int] = {}
    for j in jobs:
        st_title = j.status.value.title()
        job_status_counts[st_title] = job_status_counts.get(st_title, 0) + 1

    apps = db.execute(
        select(Application)
        .join(Job, Application.job_id == Job.id)
        .where(Job.recruiter_id == current_user.id)
        .order_by(Application.applied_at.asc())
    ).scalars().all()

    date_counts: Dict[str, int] = {}
    pipeline_counts: Dict[str, int] = {
        "Applied": 0,
        "Under Review": 0,
        "Shortlisted": 0,
        "Interview Scheduled": 0,
        "Offered": 0,
        "Hired": 0,
        "Rejected": 0,
    }

    for a in apps:
        m_key = a.applied_at.strftime("%b %Y")
        date_counts[m_key] = date_counts.get(m_key, 0) + 1

        p_name = a.status.value.replace("_", " ").title()
        pipeline_counts[p_name] = pipeline_counts.get(p_name, 0) + 1

    timeline_data = [{"date": k, "count": v} for k, v in date_counts.items()]

    return RecruiterChartsData(
        applications_over_time=timeline_data,
        job_status_distribution=job_status_counts,
        pipeline_distribution=pipeline_counts,
    )
