import io
import os
import re
from typing import List, Dict, Any, Tuple, Optional
import docx
import pdfplumber
from app.schemas.resume import ResumeValidationResult
from app.services.file_service import validate_file_extension, validate_file_signature, validate_file_size
from app.services.llm_helper import classify_document_is_resume


COMMON_TECH_SKILLS = [
    "python", "javascript", "typescript", "java", "c++", "c#", "go", "rust",
    "sql", "html", "css", "react", "angular", "vue", "node", "django", "flask",
    "fastapi", "docker", "kubernetes", "aws", "azure", "gcp", "git", "linux",
    "machine learning", "deep learning", "pandas", "numpy", "pytorch", "tensorflow",
    "postgresql", "mysql", "mongodb", "redis", "rest api", "graphql", "agile", "scrum"
]


class ResumeValidator:
    """Production 4-step resume validation pipeline."""

    STRONG_SIGNALS = {
        "skills_section": 3,
        "education_section": 3,
        "work_experience_section": 3,
    }

    MEDIUM_SIGNALS = {
        "contact_info": 2,
        "professional_summary": 2,
        "projects_section": 2,
        "certifications": 2,
    }

    WEAK_SIGNALS = {
        "internships": 1,
        "achievements": 1,
        "references": 1,
        "job_objective": 1,
    }

    THRESHOLD_SCORE = 5

    NON_RESUME_PATTERNS = [
        r"(?i)\b(score\s*card|admit\s*card|hall\s*ticket|mark\s*sheet|marks\s*statement)\b",
        r"(?i)\b(roll\s*no\.?|application\s*no\.?|registration\s*no\.?|seat\s*no\.?)\b",
        r"(?i)\b(nta\s*score|percentile|all\s*india\s*rank|cut[\s-]*off|jee\s*(main|advanced)|neet)\b",
        r"(?i)\b(father'?s\s*name|mother'?s\s*name|exam\s*centre|examination\s*date)\b",
        r"(?i)\b(tax\s*invoice|invoice\s*no\.?|gstin|bill\s*to|total\s*amount\s*due|subtotal)\b",
        r"(?i)\b(bank\s*statement|account\s*statement|ifsc|transaction\s*id|receipt\s*no\.?|balance\s*sheet)\b",
        r"(?i)\b(boarding\s*pass|aadhaar|pan\s*card|passport\s*no\.?)\b",
    ]

    def validate(
        self,
        file_bytes: bytes,
        filename: str,
        mime_type: Optional[str] = None,
        max_mb: int = 10,
    ) -> ResumeValidationResult:
        """Execute the 4-step validation pipeline on an uploaded resume."""

        # -------------------------------------------------------------
        # STEP 1: File Validation (extension, size, signature, corruption)
        # -------------------------------------------------------------
        if not file_bytes or len(file_bytes) < 50:
            return ResumeValidationResult(
                is_valid=False,
                status="empty",
                message="The uploaded file is empty or too small to be a valid document.",
                word_count=0,
                classification_score=0,
            )

        if not validate_file_extension(filename):
            return ResumeValidationResult(
                is_valid=False,
                status="invalid",
                message="Unsupported file format. Please upload a PDF (.pdf) or Word document (.docx).",
                word_count=0,
                classification_score=0,
            )

        if not validate_file_size(len(file_bytes), max_mb=max_mb):
            return ResumeValidationResult(
                is_valid=False,
                status="invalid",
                message=f"File exceeds maximum allowed size of {max_mb} MB.",
                word_count=0,
                classification_score=0,
            )

        detected_sig = validate_file_signature(file_bytes)
        ext = os.path.splitext(filename)[1].lower()

        if (ext == ".pdf" and detected_sig != "pdf") or (ext == ".docx" and detected_sig != "docx"):
            return ResumeValidationResult(
                is_valid=False,
                status="corrupted",
                message="File content does not match the file extension or the file is corrupted.",
                word_count=0,
                classification_score=0,
            )

        # -------------------------------------------------------------
        # STEP 2: Text Extraction & Scanned Detection
        # -------------------------------------------------------------
        extracted_text, extraction_error = self._extract_text(file_bytes, ext)

        if extraction_error:
            return ResumeValidationResult(
                is_valid=False,
                status=extraction_error.get("status", "corrupted"),
                message=extraction_error.get("message", "Could not extract text from document."),
                word_count=0,
                classification_score=0,
            )

        cleaned_text = re.sub(r"\s+", " ", extracted_text).strip()
        words = re.findall(r"\b[a-zA-Z0-9+#.-]+\b", cleaned_text)
        word_count = len(words)

        if word_count < 15:
            return ResumeValidationResult(
                is_valid=False,
                status="too_short",
                message="Document content is too short (fewer than 15 words). Please upload a complete resume.",
                extracted_text=cleaned_text,
                word_count=word_count,
                classification_score=0,
            )

        # -------------------------------------------------------------
        # STEP 3: Resume Classification (Negative Signals + Weighted Rules + Gemini AI)
        # -------------------------------------------------------------
        non_resume_hits = sum(1 for pat in self.NON_RESUME_PATTERNS if re.search(pat, cleaned_text))
        classification_score, detected_sections = self._classify_resume(cleaned_text)

        if non_resume_hits >= 2 and not ({"skills", "work_experience"} <= set(detected_sections)):
            return ResumeValidationResult(
                is_valid=False,
                status="invalid",
                message=(
                    "Document rejected: this file looks like a scorecard, admit card, invoice, "
                    "or official form rather than a resume/CV. Please upload your resume."
                ),
                extracted_text=cleaned_text,
                word_count=word_count,
                detected_sections=detected_sections,
                classification_score=classification_score,
            )

        # AI verification with Google Gemini (when GEMINI_API_KEY is configured)
        ai_verdict = classify_document_is_resume(cleaned_text, filename=filename)
        if ai_verdict is not None and not ai_verdict["is_resume"]:
            doc_type = ai_verdict.get("document_type") or "non-resume document"
            reason = ai_verdict.get("reason") or "It does not appear to be a candidate resume or CV."
            return ResumeValidationResult(
                is_valid=False,
                status="invalid",
                message=f"Rejected ({doc_type}): {reason} Please upload an actual resume or CV.",
                extracted_text=cleaned_text,
                word_count=word_count,
                detected_sections=detected_sections,
                classification_score=classification_score,
            )

        # Rule-based threshold fallback / structural check
        has_core_resume_sections = any(
            sec in detected_sections for sec in ("skills", "work_experience", "projects")
        )
        if classification_score < self.THRESHOLD_SCORE or (ai_verdict is None and not has_core_resume_sections):
            return ResumeValidationResult(
                is_valid=False,
                status="invalid",
                message=(
                    "Document failed resume validation. It lacks standard resume components "
                    "(skills, work experience, projects, education, or contact info)."
                ),
                extracted_text=cleaned_text,
                word_count=word_count,
                detected_sections=detected_sections,
                classification_score=classification_score,
            )

        # -------------------------------------------------------------
        # STEP 4: Successful Validation Result
        # -------------------------------------------------------------
        return ResumeValidationResult(
            is_valid=True,
            status="valid",
            message="Resume successfully validated and processed.",
            extracted_text=cleaned_text,
            word_count=word_count,
            detected_sections=detected_sections,
            classification_score=classification_score,
        )

    def _extract_text(self, file_bytes: bytes, ext: str) -> Tuple[str, Optional[Dict[str, str]]]:
        """Extract text from PDF or DOCX file bytes."""
        text_parts: List[str] = []

        if ext == ".pdf":
            try:
                with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
                    if len(pdf.pages) == 0:
                        return "", {"status": "corrupted", "message": "PDF contains no pages."}

                    for page_idx, page in enumerate(pdf.pages):
                        page_text = page.extract_text()
                        if not page_text or not page_text.strip():
                            # Fallback for PDFs with custom text positioning
                            words = page.extract_words()
                            if words:
                                page_text = " ".join(w.get("text", "") for w in words)
                        if page_text:
                            text_parts.append(page_text)

                combined = "\n".join(text_parts).strip()
                if not combined or len(combined.replace(" ", "")) < 20:
                    return "", {
                        "status": "scanned_pdf",
                        "message": "The PDF appears to be a scanned image with no selectable text. Please upload a digital PDF or Word doc.",
                    }

                return combined, None

            except Exception as e:
                return "", {
                    "status": "corrupted",
                    "message": f"Unable to parse PDF file: {str(e)}",
                }

        elif ext == ".docx":
            try:
                doc = docx.Document(io.BytesIO(file_bytes))
                for paragraph in doc.paragraphs:
                    if paragraph.text:
                        text_parts.append(paragraph.text)

                for table in doc.tables:
                    for row in table.rows:
                        row_text = " | ".join(cell.text.strip() for cell in row.cells if cell.text.strip())
                        if row_text:
                            text_parts.append(row_text)

                combined = "\n".join(text_parts).strip()
                if not combined:
                    return "", {"status": "empty", "message": "The Word document contains no readable text."}

                return combined, None

            except Exception as e:
                return "", {
                    "status": "corrupted",
                    "message": f"Unable to read DOCX file: {str(e)}",
                }

        return "", {"status": "invalid", "message": "Unsupported file format."}

    def _classify_resume(self, text: str) -> Tuple[int, List[str]]:
        """Calculate weighted signal points and list of detected sections."""
        score = 0
        detected_sections: List[str] = []
        lower_text = text.lower()

        # Strong Signal 1: Skills Section
        skills_header_match = re.search(
            r"(?i)\b(skills|technical skills|key skills|core competencies|expertise|proficiencies|tools\s*&\s*technologies)\b",
            text,
        )
        found_tech_skills = [s for s in COMMON_TECH_SKILLS if re.search(r"\b" + re.escape(s) + r"\b", lower_text)]
        if skills_header_match or len(found_tech_skills) >= 3:
            score += self.STRONG_SIGNALS["skills_section"]
            detected_sections.append("skills")

        # Strong Signal 2: Education Section
        education_header_match = re.search(
            r"(?i)\b(education|academic background|academics|qualifications|educational qualifications)\b",
            text,
        )
        degree_match = re.search(
            r"(?i)\b(bachelor|master|phd|b\.?tech|m\.?tech|b\.?s|m\.?s|b\.?sc|m\.?sc|bca|mca|degree|diploma|university|college|gpa|cgpa)\b",
            text,
        )
        if education_header_match or degree_match:
            score += self.STRONG_SIGNALS["education_section"]
            detected_sections.append("education")

        # Strong Signal 3: Work Experience Section
        exp_header_match = re.search(
            r"(?i)\b(work experience|experience|employment history|professional experience|career history|work history)\b",
            text,
        )
        dates_roles_match = re.search(
            r"(?i)\b(present|current|january|february|march|april|june|july|august|september|october|november|december|\d{4}\s*[-–]\s*(\d{4}|present))\b",
            text,
        ) and re.search(r"(?i)\b(engineer|developer|designer|manager|specialist|consultant|analyst|associate|lead|director|intern)\b", text)

        if exp_header_match or dates_roles_match:
            score += self.STRONG_SIGNALS["work_experience_section"]
            detected_sections.append("work_experience")

        # Medium Signal 1: Contact Info
        email_match = re.search(r"[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+", text)
        phone_match = re.search(r"(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}", text)
        if email_match or phone_match:
            score += self.MEDIUM_SIGNALS["contact_info"]
            detected_sections.append("contact_info")

        # Medium Signal 2: Professional Summary / Objective
        summary_match = re.search(
            r"(?i)\b(summary|professional summary|about me|career profile|executive summary|profile)\b",
            text,
        )
        if summary_match:
            score += self.MEDIUM_SIGNALS["professional_summary"]
            detected_sections.append("summary")

        # Medium Signal 3: Projects
        projects_match = re.search(
            r"(?i)\b(projects|personal projects|key projects|academic projects|portfolio)\b",
            text,
        )
        if projects_match:
            score += self.MEDIUM_SIGNALS["projects_section"]
            detected_sections.append("projects")

        # Medium Signal 4: Certifications
        cert_match = re.search(
            r"(?i)\b(certifications|certificates|licenses|credentials|courses)\b",
            text,
        )
        if cert_match:
            score += self.MEDIUM_SIGNALS["certifications"]
            detected_sections.append("certifications")

        # Weak Signals
        if re.search(r"(?i)\b(internships?|apprenticeship|trainee)\b", text):
            score += self.WEAK_SIGNALS["internships"]
            detected_sections.append("internships")

        if re.search(r"(?i)\b(achievements|awards|honors|publications|extracurricular)\b", text):
            score += self.WEAK_SIGNALS["achievements"]
            detected_sections.append("achievements")

        if re.search(r"(?i)\b(references|referees)\b", text):
            score += self.WEAK_SIGNALS["references"]
            detected_sections.append("references")

        if re.search(r"(?i)\b(objective|career objective)\b", text):
            score += self.WEAK_SIGNALS["job_objective"]
            detected_sections.append("objective")

        return score, detected_sections


resume_validator = ResumeValidator()
