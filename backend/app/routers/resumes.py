import os
import uuid
import io
from typing import List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from fastapi.responses import FileResponse, Response
from sqlalchemy import select, update
from sqlalchemy.orm import Session
from app.config import get_settings
from app.database import get_db
from app.models.user import User, UserRole
from app.models.resume import Resume, ResumeValidationStatus
from app.models.profile import JobSeekerProfile
from app.models.application import Application
from app.models.job import Job
from app.schemas.resume import ResumeOut, ResumeValidationResult
from app.schemas.auth import MessageResponse
from app.services.auth_service import get_current_active_user
from app.services.file_service import save_upload_file, delete_file, sanitize_filename
from app.services.resume_validator import resume_validator
from app.services.resume_parser import resume_parser

settings = get_settings()
router = APIRouter(prefix="/resumes", tags=["Resumes"])


async def _save_bytes_to_disk(
    file_bytes: bytes,
    original_filename: str,
    user_id: str,
    upload_dir: str,
) -> tuple:
    """Save already-read file bytes to disk. Avoids double-read of UploadFile."""
    os.makedirs(upload_dir, exist_ok=True)
    ext = os.path.splitext(original_filename)[1].lower()
    stored_filename = f"{user_id}_{uuid.uuid4().hex[:12]}{ext}"
    stored_path = os.path.join(upload_dir, stored_filename)
    with open(stored_path, "wb") as f:
        f.write(file_bytes)
    mime_map = {
        ".pdf": "application/pdf",
        ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    }
    mime_type = mime_map.get(ext, "application/octet-stream")
    return stored_path, stored_filename, len(file_bytes), mime_type


@router.post("/upload", status_code=status.HTTP_201_CREATED)
async def upload_resume(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Upload, extract, validate, and store a candidate resume."""
    # Read file bytes ONCE — reuse for both validation and saving
    file_bytes = await file.read()
    filename = sanitize_filename(file.filename or "resume.pdf")

    # Run 4-step validation pipeline
    validation = resume_validator.validate(
        file_bytes=file_bytes,
        filename=filename,
        mime_type=file.content_type,
        max_mb=settings.MAX_FILE_SIZE_MB,
    )

    if not validation.is_valid:
        # Return the human-readable message string (not a dict) so the
        # frontend can display it directly without "[object Object]"
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=validation.message,
        )

    # Save to disk using the already-read bytes (avoids double-read bug)
    stored_path, stored_filename, file_size_bytes, mime_type = await _save_bytes_to_disk(
        file_bytes=file_bytes,
        original_filename=filename,
        user_id=str(current_user.id),
        upload_dir=settings.UPLOAD_DIR,
    )

    # Deactivate existing resumes if new one is valid
    db.execute(
        update(Resume)
        .where(Resume.user_id == current_user.id)
        .values(is_active=False)
    )

    new_resume = Resume(
        user_id=current_user.id,
        original_filename=filename,
        stored_filename=stored_filename,
        file_path=stored_path,
        file_content=file_bytes,
        file_size_bytes=file_size_bytes,
        mime_type=mime_type,
        is_validated=True,
        validation_status=ResumeValidationStatus.valid,
        validation_message=validation.message,
        extracted_text=validation.extracted_text,
        word_count=validation.word_count,
        detected_sections=validation.detected_sections,
        is_active=True,
    )
    db.add(new_resume)

    # Optionally augment seeker profile with newly parsed skills
    seeker_profile = db.execute(
        select(JobSeekerProfile).where(JobSeekerProfile.user_id == current_user.id)
    ).scalar_one_or_none()

    if seeker_profile and validation.extracted_text:
        extracted_skills = resume_parser.extract_skills(validation.extracted_text)
        current_skills = set(seeker_profile.skills or [])
        updated_skills = list(current_skills.union(set(extracted_skills)))
        seeker_profile.skills = updated_skills

    db.commit()
    db.refresh(new_resume)

    resume_out = ResumeOut.model_validate(new_resume)
    # Return {resume, message} so the frontend ResumeUpload component can
    # access response.resume.id and response.resume.is_validated
    return {"resume": resume_out.model_dump(mode="json"), "message": validation.message}


@router.get("/", response_model=List[ResumeOut])
def list_resumes(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """List all resumes uploaded by the current user."""
    stmt = select(Resume).where(Resume.user_id == current_user.id).order_by(Resume.uploaded_at.desc())
    resumes = db.execute(stmt).scalars().all()
    return [ResumeOut.model_validate(r) for r in resumes]


@router.get("/{resume_id}", response_model=ResumeOut)
def get_resume(
    resume_id: uuid.UUID,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Retrieve details of a specific resume."""
    stmt = select(Resume).where(Resume.id == resume_id)
    resume = db.execute(stmt).scalar_one_or_none()

    if not resume:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found.")

    # Allow access if owner, admin, or recruiter reviewing applicant
    if resume.user_id != current_user.id and current_user.role != UserRole.admin:
        # Check if recruiter has an application from this resume
        app_stmt = (
            select(Application)
            .join(Job, Application.job_id == Job.id)
            .where(Application.resume_id == resume.id, Job.recruiter_id == current_user.id)
        )
        has_access = db.execute(app_stmt).scalar_one_or_none()
        if not has_access:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    return ResumeOut.model_validate(resume)


@router.delete("/{resume_id}", response_model=MessageResponse)
def delete_resume(
    resume_id: uuid.UUID,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Delete a resume and remove its file from disk."""
    stmt = select(Resume).where(Resume.id == resume_id, Resume.user_id == current_user.id)
    resume = db.execute(stmt).scalar_one_or_none()

    if not resume:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found.")

    delete_file(resume.file_path)
    db.delete(resume)
    db.commit()

    return MessageResponse(message="Resume deleted successfully.")


@router.put("/{resume_id}/set-active", response_model=ResumeOut)
def set_active_resume(
    resume_id: uuid.UUID,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Mark a resume as the candidate's primary active resume."""
    stmt = select(Resume).where(Resume.id == resume_id, Resume.user_id == current_user.id)
    resume = db.execute(stmt).scalar_one_or_none()

    if not resume:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found.")

    db.execute(
        update(Resume)
        .where(Resume.user_id == current_user.id)
        .values(is_active=False)
    )
    resume.is_active = True
    db.commit()
    db.refresh(resume)

    return ResumeOut.model_validate(resume)


@router.get("/{resume_id}/download")
def download_resume(
    resume_id: uuid.UUID,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Securely download resume document file."""
    stmt = select(Resume).where(Resume.id == resume_id)
    resume = db.execute(stmt).scalar_one_or_none()

    if not resume:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found.")

    if resume.user_id != current_user.id and current_user.role != UserRole.admin:
        app_stmt = (
            select(Application)
            .join(Job, Application.job_id == Job.id)
            .where(Application.resume_id == resume.id, Job.recruiter_id == current_user.id)
        )
        has_access = db.execute(app_stmt).scalar_one_or_none()
        if not has_access:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    if os.path.exists(resume.file_path):
        return FileResponse(
            path=resume.file_path,
            filename=resume.original_filename,
            media_type=resume.mime_type or "application/octet-stream",
        )

    if resume.file_content:
        return Response(
            content=resume.file_content,
            media_type=resume.mime_type or "application/octet-stream",
            headers={
                "Content-Disposition": f'attachment; filename="{sanitize_filename(resume.original_filename)}"'
            },
        )

    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume file not found.")
