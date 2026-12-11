from datetime import datetime
from typing import Optional, List, Dict, Any
from uuid import UUID
from pydantic import BaseModel
from app.models.resume import ResumeValidationStatus


class ResumeValidationResult(BaseModel):
    is_valid: bool
    status: str
    message: str
    extracted_text: Optional[str] = None
    word_count: int = 0
    detected_sections: List[str] = []
    classification_score: int = 0


class ResumeOut(BaseModel):
    id: UUID
    user_id: UUID
    original_filename: str
    stored_filename: str
    file_size_bytes: int
    mime_type: str
    is_validated: bool
    validation_status: ResumeValidationStatus
    validation_message: Optional[str] = None
    word_count: int
    detected_sections: List[str] = []
    is_active: bool
    uploaded_at: datetime
    updated_at: datetime
    extracted_text: Optional[str] = None

    model_config = {"from_attributes": True}


class AnalysisSuggestion(BaseModel):
    category: str
    priority: str  # high, medium, low
    text: str


class ResumeAnalysisOut(BaseModel):
    id: UUID
    resume_id: UUID
    job_id: Optional[UUID] = None
    job_description_snapshot: Optional[str] = None
    total_score: float
    skills_score: float
    keyword_score: float
    experience_score: float
    education_score: float
    projects_score: float
    structure_score: float
    matching_skills: List[str] = []
    missing_required_skills: List[str] = []
    missing_preferred_skills: List[str] = []
    matching_keywords: List[str] = []
    missing_keywords: List[str] = []
    formatting_warnings: List[str] = []
    suggestions: List[Dict[str, Any]] = []
    extracted_candidate_skills: List[str] = []
    created_at: datetime

    model_config = {"from_attributes": True}


class AnalyzeResumeRequest(BaseModel):
    resume_id: UUID
    job_id: Optional[UUID] = None
    job_description: Optional[str] = None
