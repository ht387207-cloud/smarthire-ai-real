import uuid
from datetime import datetime
import enum
from sqlalchemy import Column, String, Integer, Float, Text, Boolean, DateTime, Enum, ForeignKey, JSON, Uuid, LargeBinary
from sqlalchemy.orm import relationship
from app.database import Base


class ResumeValidationStatus(str, enum.Enum):
    pending = "pending"
    valid = "valid"
    invalid = "invalid"
    corrupted = "corrupted"
    scanned_pdf = "scanned_pdf"
    too_short = "too_short"
    empty = "empty"


class Resume(Base):
    __tablename__ = "resumes"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    user_id = Column(Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    original_filename = Column(String(255), nullable=False)
    stored_filename = Column(String(255), nullable=False, unique=True)
    file_path = Column(String(500), nullable=False)
    file_content = Column(LargeBinary(length=16 * 1024 * 1024), nullable=True)
    file_size_bytes = Column(Integer, nullable=False)
    mime_type = Column(String(100), nullable=False)
    is_validated = Column(Boolean, default=False, nullable=False)
    validation_status = Column(
        Enum(ResumeValidationStatus, name="resume_validation_status", native_enum=False),
        default=ResumeValidationStatus.pending,
        nullable=False,
    )
    validation_message = Column(Text, nullable=True)
    extracted_text = Column(Text, nullable=True)
    word_count = Column(Integer, default=0, nullable=False)
    detected_sections = Column(JSON, default=list, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    uploaded_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    # Relationships
    user = relationship("User", back_populates="resumes")
    analyses = relationship("ResumeAnalysis", back_populates="resume", cascade="all, delete-orphan")
    applications = relationship("Application", back_populates="resume")


class ResumeAnalysis(Base):
    __tablename__ = "resume_analyses"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    resume_id = Column(Uuid(as_uuid=True), ForeignKey("resumes.id", ondelete="CASCADE"), nullable=False, index=True)
    job_id = Column(Uuid(as_uuid=True), ForeignKey("jobs.id", ondelete="SET NULL"), nullable=True, index=True)
    job_description_snapshot = Column(Text, nullable=True)
    total_score = Column(Float, nullable=False, default=0.0)
    skills_score = Column(Float, nullable=False, default=0.0)
    keyword_score = Column(Float, nullable=False, default=0.0)
    experience_score = Column(Float, nullable=False, default=0.0)
    education_score = Column(Float, nullable=False, default=0.0)
    projects_score = Column(Float, nullable=False, default=0.0)
    structure_score = Column(Float, nullable=False, default=0.0)
    matching_skills = Column(JSON, default=list, nullable=False)
    missing_required_skills = Column(JSON, default=list, nullable=False)
    missing_preferred_skills = Column(JSON, default=list, nullable=False)
    matching_keywords = Column(JSON, default=list, nullable=False)
    missing_keywords = Column(JSON, default=list, nullable=False)
    formatting_warnings = Column(JSON, default=list, nullable=False)
    suggestions = Column(JSON, default=list, nullable=False)
    extracted_candidate_skills = Column(JSON, default=list, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    resume = relationship("Resume", back_populates="analyses")
    job = relationship("Job", back_populates="analyses")
