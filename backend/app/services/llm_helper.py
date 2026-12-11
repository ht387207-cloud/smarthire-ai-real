import logging
from typing import Any, Dict, List, Literal, Optional
from google import genai
from google.genai import errors as genai_errors
from google.genai import types as genai_types
from pydantic import BaseModel, Field
from app.config import get_settings

logger = logging.getLogger("smarthire.llm")

VALID_PRIORITIES = {"high", "medium", "low"}


class ResumeClassificationSchema(BaseModel):
    is_resume: bool
    document_type: str = Field(default="Non-Resume Document")
    reason: str = Field(default="")


class SuggestionItemSchema(BaseModel):
    category: Literal["skills", "keywords", "experience", "impact", "formatting"]
    priority: Literal["high", "medium", "low"]
    text: str


class ATSEvaluationSchema(BaseModel):
    detected_skills: List[str] = Field(default_factory=list)
    missing_skills: List[str] = Field(default_factory=list)
    detected_keywords: List[str] = Field(default_factory=list)
    missing_keywords: List[str] = Field(default_factory=list)
    suggestions: List[SuggestionItemSchema] = Field(default_factory=list)


class JobMatchInsightSchema(BaseModel):
    explanation: str
    top_strengths: List[str] = Field(default_factory=list)
    skill_gaps: List[str] = Field(default_factory=list)


def _get_gemini_client() -> Optional[genai.Client]:
    """Build an official Google GenAI client if GEMINI_API_KEY is configured."""
    settings = get_settings()
    api_key = (settings.GEMINI_API_KEY or "").strip()
    if not api_key:
        return None
    return genai.Client(
        api_key=api_key,
        http_options=genai_types.HttpOptions(api_version="v1beta"),
    )


def _generate_structured(
    system_prompt: str,
    user_prompt: str,
    schema: type[BaseModel],
    temperature: float = 0.2,
    max_output_tokens: int = 800,
) -> Optional[BaseModel]:
    """Call Gemini via the official google-genai SDK with structured Pydantic validation."""
    client = _get_gemini_client()
    if client is None:
        return None

    settings = get_settings()
    model = (settings.GEMINI_MODEL or "gemini-3.1-flash-lite-preview").strip()

    try:
        response = client.models.generate_content(
            model=model,
            contents=user_prompt,
            config=genai_types.GenerateContentConfig(
                system_instruction=system_prompt,
                response_mime_type="application/json",
                response_schema=schema,
                temperature=temperature,
                max_output_tokens=max_output_tokens,
            ),
        )
        parsed = getattr(response, "parsed", None)
        if isinstance(parsed, schema):
            return parsed
        if getattr(response, "text", None):
            return schema.model_validate_json(response.text)
        return None
    except genai_errors.APIError as exc:
        logger.warning("Gemini API error (%s): skipping AI enrichment.", exc.code)
        return None
    except Exception as exc:
        logger.warning("Gemini call failed (%s); falling back to rule-based engine.", type(exc).__name__)
        return None


def classify_document_is_resume(
    extracted_text: str,
    filename: str = "",
) -> Optional[Dict[str, Any]]:
    """
    Use Google Gemini SDK to verify whether an uploaded document is a genuine Resume / CV
    and reject unrelated documents (scorecards, admit cards, invoices, notes, etc.).
    """
    system_prompt = (
        "You are a strict document classifier for a job portal resume uploader. "
        "Determine whether the provided document text is a genuine job seeker Resume / CV "
        "(including student/fresher resumes with education, skills, and projects) "
        "OR a non-resume document (such as an exam scorecard, JEE/NEET/board result, "
        "mark sheet, admit card, hall ticket, degree/course certificate alone, invoice, "
        "receipt, bank statement, ID card, syllabus, textbook, assignment, or random text). "
        "Never fabricate document contents. Be concise."
    )
    user_prompt = f"Filename: {filename}\n\nDocument text (excerpt):\n{extracted_text[:3000]}"

    result = _generate_structured(
        system_prompt=system_prompt,
        user_prompt=user_prompt,
        schema=ResumeClassificationSchema,
        temperature=0.1,
        max_output_tokens=250,
    )
    if not isinstance(result, ResumeClassificationSchema):
        return None

    return {
        "is_resume": result.is_resume,
        "document_type": result.document_type.strip() or "Non-Resume Document",
        "reason": result.reason.strip(),
    }


def evaluate_ats_with_gemini(
    resume_text: str,
    job_description: str,
    matching_skills: List[str],
    missing_required_skills: List[str],
    missing_keywords: List[str],
    total_score: float,
) -> Optional[ATSEvaluationSchema]:
    """
    Use Google Gemini SDK to extract verified skills, keyword gaps, and tailored ATS suggestions.
    Returns None when unavailable so callers keep deterministic rule-based results.
    """
    system_prompt = (
        "You are an expert ATS resume evaluator and technical recruiter. "
        "Analyze ONLY what is actually written in the candidate resume and target job description. "
        "Do NOT invent skills, jobs, or credentials that are not present in the resume text. "
        "Return structured JSON with: "
        "- detected_skills: technical/domain skills explicitly present in the resume (max 15), "
        "- missing_skills: important skills from the job description missing in the resume (max 10), "
        "- detected_keywords: job-relevant keywords found in the resume (max 12), "
        "- missing_keywords: important job-description keywords absent from the resume (max 12), "
        "- suggestions: 3 to 5 specific, actionable recommendations with category, priority, and text."
    )
    user_prompt = (
        f"Baseline ATS Score: {total_score}/100\n"
        f"Already Matched Skills: {', '.join(matching_skills[:15]) or 'None'}\n"
        f"Missing Required Skills: {', '.join(missing_required_skills[:10]) or 'None'}\n"
        f"Missing Keywords: {', '.join(missing_keywords[:10]) or 'None'}\n\n"
        f"Target Job Description (excerpt):\n{job_description[:1800]}\n\n"
        f"Candidate Resume (excerpt):\n{resume_text[:2500]}"
    )

    result = _generate_structured(
        system_prompt=system_prompt,
        user_prompt=user_prompt,
        schema=ATSEvaluationSchema,
        temperature=0.3,
        max_output_tokens=900,
    )
    return result if isinstance(result, ATSEvaluationSchema) else None


def generate_ai_resume_suggestions(
    resume_text: str,
    job_description: str,
    matching_skills: List[str],
    missing_required_skills: List[str],
    missing_keywords: List[str],
    total_score: float,
) -> Optional[List[Dict[str, Any]]]:
    """Backward-compatible wrapper returning structured ATS suggestion dicts."""
    evaluation = evaluate_ats_with_gemini(
        resume_text=resume_text,
        job_description=job_description,
        matching_skills=matching_skills,
        missing_required_skills=missing_required_skills,
        missing_keywords=missing_keywords,
        total_score=total_score,
    )
    if not evaluation or not evaluation.suggestions:
        return None
    return [
        {"category": s.category, "priority": s.priority, "text": s.text.strip()}
        for s in evaluation.suggestions[:5]
        if s.text.strip()
    ] or None


def explain_job_match_with_gemini(
    job_title: str,
    job_description: str,
    matching_skills: List[str],
    missing_skills: List[str],
    match_percentage: float,
    resume_text: Optional[str] = None,
) -> Optional[Dict[str, Any]]:
    """Generate grounded job-match and skill-gap explanation using Gemini SDK."""
    system_prompt = (
        "You are a concise AI career advisor. Explain why this job matches or has skill gaps "
        "for the candidate based strictly on the provided skills and match score. "
        "Keep 'explanation' to 2 clear sentences."
    )
    user_prompt = (
        f"Job Title: {job_title}\n"
        f"Match Score: {match_percentage}%\n"
        f"Matching Skills: {', '.join(matching_skills[:12]) or 'None'}\n"
        f"Missing Skills: {', '.join(missing_skills[:10]) or 'None'}\n"
        f"Job Description Excerpt: {job_description[:1000]}\n"
        f"Resume Excerpt: {(resume_text or '')[:1000]}"
    )

    result = _generate_structured(
        system_prompt=system_prompt,
        user_prompt=user_prompt,
        schema=JobMatchInsightSchema,
        temperature=0.3,
        max_output_tokens=300,
    )
    if not isinstance(result, JobMatchInsightSchema):
        return None
    return {
        "explanation": result.explanation.strip(),
        "top_strengths": result.top_strengths[:5],
        "skill_gaps": result.skill_gaps[:5],
    }
