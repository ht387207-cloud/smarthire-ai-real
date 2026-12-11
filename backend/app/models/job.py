import uuid
from datetime import datetime, date
import enum
from sqlalchemy import Column, String, Integer, Text, Boolean, DateTime, Date, Enum, ForeignKey, JSON, Uuid
from sqlalchemy.orm import relationship
from app.database import Base


class JobStatus(str, enum.Enum):
    draft = "draft"
    published = "published"
    closed = "closed"
    deleted = "deleted"


class EmploymentType(str, enum.Enum):
    full_time = "full_time"
    part_time = "part_time"
    contract = "contract"
    internship = "internship"
    freelance = "freelance"


class WorkMode(str, enum.Enum):
    onsite = "onsite"
    remote = "remote"
    hybrid = "hybrid"


class ExperienceLevel(str, enum.Enum):
    entry = "entry"
    mid = "mid"
    senior = "senior"
    lead = "lead"
    executive = "executive"
    any = "any"


class Job(Base):
    __tablename__ = "jobs"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    recruiter_id = Column(Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    company_id = Column(Uuid(as_uuid=True), ForeignKey("companies.id", ondelete="SET NULL"), nullable=True, index=True)
    title = Column(String(255), nullable=False, index=True)
    company_name_override = Column(String(255), nullable=True)
    description = Column(Text, nullable=False)
    responsibilities = Column(Text, nullable=True)
    required_skills = Column(JSON, default=list, nullable=False)
    preferred_skills = Column(JSON, default=list, nullable=False)
    min_qualifications = Column(Text, nullable=True)
    experience_level = Column(
        Enum(ExperienceLevel, name="job_experience_level", native_enum=False),
        default=ExperienceLevel.mid,
        nullable=False,
    )
    min_experience_years = Column(Integer, default=0, nullable=False)
    max_experience_years = Column(Integer, nullable=True)
    location = Column(String(255), nullable=False, default="Remote")
    work_mode = Column(
        Enum(WorkMode, name="work_mode", native_enum=False),
        default=WorkMode.remote,
        nullable=False,
    )
    employment_type = Column(
        Enum(EmploymentType, name="employment_type", native_enum=False),
        default=EmploymentType.full_time,
        nullable=False,
    )
    salary_min = Column(Integer, nullable=True)
    salary_max = Column(Integer, nullable=True)
    salary_currency = Column(String(10), default="USD", nullable=False)
    application_deadline = Column(Date, nullable=True)
    vacancies = Column(Integer, default=1, nullable=False)
    status = Column(
        Enum(JobStatus, name="job_status", native_enum=False),
        default=JobStatus.draft,
        nullable=False,
        index=True,
    )
    views_count = Column(Integer, default=0, nullable=False)
    is_sample = Column(Boolean, default=False, nullable=False)
    posted_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    closed_at = Column(DateTime, nullable=True)

    # Relationships
    recruiter = relationship("User", back_populates="posted_jobs")
    company = relationship("Company", back_populates="jobs")
    skills = relationship("JobSkill", back_populates="job", cascade="all, delete-orphan")
    applications = relationship("Application", back_populates="job", cascade="all, delete-orphan")
    saved_by = relationship("SavedJob", back_populates="job", cascade="all, delete-orphan")
    analyses = relationship("ResumeAnalysis", back_populates="job")


class JobSkill(Base):
    __tablename__ = "job_skills"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    job_id = Column(Uuid(as_uuid=True), ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False, index=True)
    skill_name = Column(String(100), nullable=False, index=True)
    is_required = Column(Boolean, default=True, nullable=False)

    # Relationship
    job = relationship("Job", back_populates="skills")
