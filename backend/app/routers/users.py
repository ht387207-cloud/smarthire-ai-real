import os
import uuid
from typing import Any, Dict, Union
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.config import get_settings
from app.database import get_db
from app.models.user import User, UserRole
from app.models.profile import JobSeekerProfile, RecruiterProfile, Company
from app.schemas.profile import (
    JobSeekerProfileOut,
    JobSeekerProfileUpdate,
    RecruiterProfileOut,
    RecruiterProfileUpdate,
)
from app.schemas.auth import MessageResponse
from app.services.auth_service import get_current_active_user
from app.services.file_service import sanitize_filename

settings = get_settings()
router = APIRouter(prefix="/users", tags=["Users & Profiles"])


def _compute_seeker_completion(profile: JobSeekerProfile) -> int:
    """Calculate profile completion percentage based on filled sections."""
    score = 0
    if profile.full_name:
        score += 10
    if profile.headline:
        score += 10
    if profile.bio:
        score += 10
    if profile.location or profile.phone:
        score += 10
    if profile.skills and len(profile.skills) > 0:
        score += 15
    if profile.education and len(profile.education) > 0:
        score += 15
    if (profile.work_experience and len(profile.work_experience) > 0) or (profile.internships and len(profile.internships) > 0):
        score += 15
    if profile.projects and len(profile.projects) > 0:
        score += 15
    return min(100, score)


@router.get("/profile")
def get_user_profile(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Retrieve profile for the current user (JobSeekerProfile or RecruiterProfile)."""
    if current_user.role == UserRole.job_seeker:
        stmt = select(JobSeekerProfile).where(JobSeekerProfile.user_id == current_user.id)
        profile = db.execute(stmt).scalar_one_or_none()
        if not profile:
            profile = JobSeekerProfile(
                user_id=current_user.id,
                full_name=current_user.email.split("@")[0].title(),
                skills=[],
                education=[],
                work_experience=[],
                internships=[],
                projects=[],
                certifications=[],
                preferred_locations=[],
            )
            db.add(profile)
            db.commit()
            db.refresh(profile)
        return JobSeekerProfileOut.model_validate(profile)

    elif current_user.role == UserRole.recruiter:
        stmt = select(RecruiterProfile).where(RecruiterProfile.user_id == current_user.id)
        profile = db.execute(stmt).scalar_one_or_none()
        if not profile:
            profile = RecruiterProfile(
                user_id=current_user.id,
                full_name=current_user.email.split("@")[0].title(),
            )
            db.add(profile)
            db.commit()
            db.refresh(profile)
        return RecruiterProfileOut.model_validate(profile)

    else:
        return {"id": current_user.id, "email": current_user.email, "role": current_user.role.value}


@router.put("/profile")
def update_user_profile(
    payload: Dict[str, Any],
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Update user profile based on role."""
    if current_user.role == UserRole.job_seeker:
        stmt = select(JobSeekerProfile).where(JobSeekerProfile.user_id == current_user.id)
        profile = db.execute(stmt).scalar_one_or_none()
        if not profile:
            profile = JobSeekerProfile(user_id=current_user.id, full_name=current_user.email.split("@")[0])
            db.add(profile)
            db.flush()

        for field, value in payload.items():
            if hasattr(profile, field) and field not in ("id", "user_id", "created_at", "updated_at"):
                setattr(profile, field, value)

        profile.profile_completion_pct = _compute_seeker_completion(profile)
        db.commit()
        db.refresh(profile)
        return JobSeekerProfileOut.model_validate(profile)

    elif current_user.role == UserRole.recruiter:
        stmt = select(RecruiterProfile).where(RecruiterProfile.user_id == current_user.id)
        profile = db.execute(stmt).scalar_one_or_none()
        if not profile:
            profile = RecruiterProfile(user_id=current_user.id, full_name=current_user.email.split("@")[0])
            db.add(profile)
            db.flush()

        for field, value in payload.items():
            if hasattr(profile, field) and field not in ("id", "user_id", "created_at", "updated_at"):
                setattr(profile, field, value)

        db.commit()
        db.refresh(profile)
        return RecruiterProfileOut.model_validate(profile)

    raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unsupported user role for profile update.")


@router.post("/avatar")
async def upload_avatar(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Upload and update user profile avatar image."""
    allowed_image_exts = {".jpg", ".jpeg", ".png", ".webp"}
    clean_name = sanitize_filename(file.filename or "avatar.png")
    ext = os.path.splitext(clean_name)[1].lower()

    if ext not in allowed_image_exts:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid image format. Allowed formats: JPG, JPEG, PNG, WEBP.",
        )

    avatar_dir = os.path.join(settings.UPLOAD_DIR, "avatars")
    os.makedirs(avatar_dir, exist_ok=True)

    filename = f"{current_user.id}_{uuid.uuid4().hex[:8]}{ext}"
    dest_path = os.path.join(avatar_dir, filename)

    contents = await file.read()
    with open(dest_path, "wb") as f:
        f.write(contents)

    avatar_url = f"/uploads/resumes/avatars/{filename}"

    if current_user.role == UserRole.job_seeker:
        stmt = select(JobSeekerProfile).where(JobSeekerProfile.user_id == current_user.id)
        profile = db.execute(stmt).scalar_one_or_none()
        if profile:
            profile.avatar_url = avatar_url
            db.commit()
    elif current_user.role == UserRole.recruiter:
        stmt = select(RecruiterProfile).where(RecruiterProfile.user_id == current_user.id)
        profile = db.execute(stmt).scalar_one_or_none()
        if profile:
            profile.avatar_url = avatar_url
            db.commit()

    return {"avatar_url": avatar_url, "message": "Avatar uploaded successfully."}


@router.delete("/account", response_model=MessageResponse)
def delete_user_account(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Permanently delete the user account and cascade delete all associated data."""
    db.delete(current_user)
    db.commit()
    return MessageResponse(message="User account and all associated data have been permanently deleted.")


@router.get("/data-export")
def export_user_data(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Export all personal data belonging to the user in compliance with privacy regulations."""
    export_payload: Dict[str, Any] = {
        "user": {
            "id": str(current_user.id),
            "email": current_user.email,
            "role": current_user.role.value,
            "created_at": current_user.created_at.isoformat(),
        },
        "profile": None,
        "resumes": [],
        "applications": [],
    }

    if current_user.job_seeker_profile:
        p = current_user.job_seeker_profile
        export_payload["profile"] = {
            "full_name": p.full_name,
            "headline": p.headline,
            "bio": p.bio,
            "skills": p.skills,
            "education": p.education,
            "work_experience": p.work_experience,
            "projects": p.projects,
            "certifications": p.certifications,
        }

    for r in current_user.resumes:
        export_payload["resumes"].append({
            "id": str(r.id),
            "filename": r.original_filename,
            "uploaded_at": r.uploaded_at.isoformat(),
            "word_count": r.word_count,
            "status": r.validation_status.value,
        })

    for a in current_user.applications:
        export_payload["applications"].append({
            "id": str(a.id),
            "job_id": str(a.job_id),
            "status": a.status.value,
            "applied_at": a.applied_at.isoformat(),
            "cover_letter": a.cover_letter,
        })

    return export_payload
