import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User, UserRole
from app.models.resume import Resume, ResumeAnalysis
from app.models.job import Job
from app.schemas.resume import ResumeAnalysisOut, AnalyzeResumeRequest
from app.services.auth_service import get_current_active_user
from app.services.ats_scorer import ats_scorer

router = APIRouter(prefix="/analyzer", tags=["Resume Analyzer & ATS"])


@router.post("/analyze", response_model=ResumeAnalysisOut, status_code=status.HTTP_201_CREATED)
def analyze_resume(
    payload: AnalyzeResumeRequest,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Perform comprehensive ATS scoring and keyword analysis against a job description."""
    stmt = select(Resume).where(Resume.id == payload.resume_id)
    resume = db.execute(stmt).scalar_one_or_none()

    if not resume:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found.")

    if resume.user_id != current_user.id and current_user.role != UserRole.admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    if not resume.extracted_text:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The selected resume does not contain extracted text to analyze.",
        )

    job_obj = None
    jd_snapshot = ""
    job_req_skills = None
    job_pref_skills = None
    job_exp_years = None

    if payload.job_id:
        job_stmt = select(Job).where(Job.id == payload.job_id)
        job_obj = db.execute(job_stmt).scalar_one_or_none()
        if not job_obj:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job opening not found.")

        jd_snapshot = f"{job_obj.title}\n\n{job_obj.description}"
        if job_obj.responsibilities:
            jd_snapshot += f"\n\nResponsibilities:\n{job_obj.responsibilities}"
        if job_obj.min_qualifications:
            jd_snapshot += f"\n\nQualifications:\n{job_obj.min_qualifications}"

        job_req_skills = job_obj.required_skills
        job_pref_skills = job_obj.preferred_skills
        job_exp_years = job_obj.min_experience_years
    elif payload.job_description:
        jd_snapshot = payload.job_description.strip()
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Either a job_id or a job_description text must be provided.",
        )

    # Execute scoring engine
    result = ats_scorer.score(
        resume_text=resume.extracted_text,
        job_description=jd_snapshot,
        job_required_skills=job_req_skills,
        job_preferred_skills=job_pref_skills,
        job_min_experience_years=job_exp_years,
    )

    analysis = ResumeAnalysis(
        resume_id=resume.id,
        job_id=job_obj.id if job_obj else None,
        job_description_snapshot=jd_snapshot[:5000],
        total_score=result.total_score,
        skills_score=result.skills_score,
        keyword_score=result.keyword_score,
        experience_score=result.experience_score,
        education_score=result.education_score,
        projects_score=result.projects_score,
        structure_score=result.structure_score,
        matching_skills=result.matching_skills,
        missing_required_skills=result.missing_required_skills,
        missing_preferred_skills=result.missing_preferred_skills,
        matching_keywords=result.matching_keywords,
        missing_keywords=result.missing_keywords,
        formatting_warnings=result.formatting_warnings,
        suggestions=result.suggestions,
        extracted_candidate_skills=result.extracted_candidate_skills,
    )
    db.add(analysis)
    db.commit()
    db.refresh(analysis)

    return ResumeAnalysisOut.model_validate(analysis)


@router.get("/history", response_model=List[ResumeAnalysisOut])
def get_analysis_history(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Retrieve historical resume ATS analyses performed by the user."""
    stmt = (
        select(ResumeAnalysis)
        .join(Resume, ResumeAnalysis.resume_id == Resume.id)
        .where(Resume.user_id == current_user.id)
        .order_by(ResumeAnalysis.created_at.desc())
    )
    analyses = db.execute(stmt).scalars().all()
    return [ResumeAnalysisOut.model_validate(a) for a in analyses]


@router.get("/analyses/{analysis_id}", response_model=ResumeAnalysisOut)
def get_analysis(
    analysis_id: uuid.UUID,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Get full details of a specific ATS analysis."""
    stmt = select(ResumeAnalysis).where(ResumeAnalysis.id == analysis_id)
    analysis = db.execute(stmt).scalar_one_or_none()

    if not analysis:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Analysis report not found.")

    if analysis.resume.user_id != current_user.id and current_user.role != UserRole.admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    return ResumeAnalysisOut.model_validate(analysis)
