from datetime import datetime
from typing import Optional, List, Any, Dict
from uuid import UUID
from pydantic import BaseModel, Field
from app.models.profile import ProfileExperienceLevel, RemotePreference


# Company Schemas
class CompanyBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    industry: Optional[str] = None
    website: Optional[str] = None
    logo_url: Optional[str] = None
    size: Optional[str] = None
    founded_year: Optional[int] = None
    location: Optional[str] = None


class CompanyCreate(CompanyBase):
    pass


class CompanyUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    industry: Optional[str] = None
    website: Optional[str] = None
    logo_url: Optional[str] = None
    size: Optional[str] = None
    founded_year: Optional[int] = None
    location: Optional[str] = None


class CompanyOut(CompanyBase):
    id: UUID
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# Job Seeker Profile Schemas
class EducationItem(BaseModel):
    institution: str
    degree: str
    field: Optional[str] = None
    start_year: Optional[int] = None
    end_year: Optional[int] = None
    gpa: Optional[str] = None


class WorkExperienceItem(BaseModel):
    company: str
    title: str
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    current: bool = False
    description: Optional[str] = None
    skills_used: List[str] = []


class ProjectItem(BaseModel):
    name: str
    description: Optional[str] = None
    technologies: List[str] = []
    url: Optional[str] = None
    github_url: Optional[str] = None


class CertificationItem(BaseModel):
    name: str
    issuer: Optional[str] = None
    year: Optional[int] = None
    url: Optional[str] = None


class JobSeekerProfileBase(BaseModel):
    full_name: str
    headline: Optional[str] = None
    bio: Optional[str] = None
    phone: Optional[str] = None
    location: Optional[str] = None
    avatar_url: Optional[str] = None
    desired_job_title: Optional[str] = None
    experience_level: ProfileExperienceLevel = ProfileExperienceLevel.entry
    skills: List[str] = []
    education: List[Dict[str, Any]] = []
    work_experience: List[Dict[str, Any]] = []
    internships: List[Dict[str, Any]] = []
    projects: List[Dict[str, Any]] = []
    certifications: List[Dict[str, Any]] = []
    portfolio_url: Optional[str] = None
    github_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    preferred_locations: List[str] = []
    remote_preference: RemotePreference = RemotePreference.flexible
    expected_salary_min: Optional[int] = None
    expected_salary_max: Optional[int] = None


class JobSeekerProfileCreate(JobSeekerProfileBase):
    pass


class JobSeekerProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    headline: Optional[str] = None
    bio: Optional[str] = None
    phone: Optional[str] = None
    location: Optional[str] = None
    avatar_url: Optional[str] = None
    desired_job_title: Optional[str] = None
    experience_level: Optional[ProfileExperienceLevel] = None
    skills: Optional[List[str]] = None
    education: Optional[List[Dict[str, Any]]] = None
    work_experience: Optional[List[Dict[str, Any]]] = None
    internships: Optional[List[Dict[str, Any]]] = None
    projects: Optional[List[Dict[str, Any]]] = None
    certifications: Optional[List[Dict[str, Any]]] = None
    portfolio_url: Optional[str] = None
    github_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    preferred_locations: Optional[List[str]] = None
    remote_preference: Optional[RemotePreference] = None
    expected_salary_min: Optional[int] = None
    expected_salary_max: Optional[int] = None


class JobSeekerProfileOut(JobSeekerProfileBase):
    id: UUID
    user_id: UUID
    profile_completion_pct: int
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# Recruiter Profile Schemas
class RecruiterProfileBase(BaseModel):
    full_name: str
    phone: Optional[str] = None
    avatar_url: Optional[str] = None
    company_id: Optional[UUID] = None
    job_title: Optional[str] = None
    bio: Optional[str] = None


class RecruiterProfileCreate(RecruiterProfileBase):
    pass


class RecruiterProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    avatar_url: Optional[str] = None
    company_id: Optional[UUID] = None
    job_title: Optional[str] = None
    bio: Optional[str] = None


class RecruiterProfileOut(RecruiterProfileBase):
    id: UUID
    user_id: UUID
    company: Optional[CompanyOut] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
