from datetime import datetime, date
from typing import Optional, List, Dict, Any
from uuid import UUID
from pydantic import BaseModel, Field
from app.models.job import JobStatus, EmploymentType, WorkMode, ExperienceLevel
from app.schemas.profile import CompanyOut


class JobSkillSchema(BaseModel):
    id: Optional[UUID] = None
    skill_name: str
    is_required: bool = True

    model_config = {"from_attributes": True}


class JobBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    company_name_override: Optional[str] = None
    description: str = Field(..., min_length=10)
    responsibilities: Optional[str] = None
    required_skills: List[str] = []
    preferred_skills: List[str] = []
    min_qualifications: Optional[str] = None
    experience_level: ExperienceLevel = ExperienceLevel.mid
    min_experience_years: int = 0
    max_experience_years: Optional[int] = None
    location: str = "Remote"
    work_mode: WorkMode = WorkMode.remote
    employment_type: EmploymentType = EmploymentType.full_time
    salary_min: Optional[int] = None
    salary_max: Optional[int] = None
    salary_currency: str = "USD"
    application_deadline: Optional[date] = None
    vacancies: int = 1


class JobCreate(JobBase):
    company_id: Optional[UUID] = None
    status: JobStatus = JobStatus.draft


class JobUpdate(BaseModel):
    title: Optional[str] = None
    company_id: Optional[UUID] = None
    company_name_override: Optional[str] = None
    description: Optional[str] = None
    responsibilities: Optional[str] = None
    required_skills: Optional[List[str]] = None
    preferred_skills: Optional[List[str]] = None
    min_qualifications: Optional[str] = None
    experience_level: Optional[ExperienceLevel] = None
    min_experience_years: Optional[int] = None
    max_experience_years: Optional[int] = None
    location: Optional[str] = None
    work_mode: Optional[WorkMode] = None
    employment_type: Optional[EmploymentType] = None
    salary_min: Optional[int] = None
    salary_max: Optional[int] = None
    salary_currency: Optional[str] = None
    application_deadline: Optional[date] = None
    vacancies: Optional[int] = None
    status: Optional[JobStatus] = None


class JobListItem(BaseModel):
    id: UUID
    recruiter_id: UUID
    company_id: Optional[UUID] = None
    title: str
    company_name: Optional[str] = None
    company_logo: Optional[str] = None
    location: str
    work_mode: WorkMode
    employment_type: EmploymentType
    experience_level: ExperienceLevel
    salary_min: Optional[int] = None
    salary_max: Optional[int] = None
    salary_currency: str = "USD"
    required_skills: List[str] = []
    status: JobStatus
    views_count: int
    posted_at: datetime
    application_deadline: Optional[date] = None
    match_percentage: Optional[float] = None

    model_config = {"from_attributes": True}


class JobOut(JobBase):
    id: UUID
    recruiter_id: UUID
    company_id: Optional[UUID] = None
    status: JobStatus
    views_count: int
    is_sample: bool
    posted_at: datetime
    updated_at: datetime
    closed_at: Optional[datetime] = None
    company: Optional[CompanyOut] = None
    skills: List[JobSkillSchema] = []
    match_percentage: Optional[float] = None
    match_details: Optional[Dict[str, Any]] = None
    applications_count: Optional[int] = None

    model_config = {"from_attributes": True}


class JobListResponse(BaseModel):
    items: List[JobListItem]
    total: int
    page: int
    page_size: int
    pages: int
