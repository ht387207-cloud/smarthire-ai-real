import re
from dataclasses import dataclass, field
from typing import List, Dict, Any, Optional, Set
from app.services.resume_parser import resume_parser, SKILL_MAP
from app.services.llm_helper import evaluate_ats_with_gemini


@dataclass
class ScoringResult:
    total_score: float
    skills_score: float
    keyword_score: float
    experience_score: float
    education_score: float
    projects_score: float
    structure_score: float
    matching_skills: List[str]
    missing_required_skills: List[str]
    missing_preferred_skills: List[str]
    matching_keywords: List[str]
    missing_keywords: List[str]
    formatting_warnings: List[str]
    suggestions: List[Dict[str, Any]]
    extracted_candidate_skills: List[str]


# Skill families for partial credit calculations
SKILL_FAMILIES = [
    {"React", "Vue.js", "Angular", "Svelte", "Next.js"},
    {"FastAPI", "Flask", "Django"},
    {"Express.js", "NestJS", "Node.js"},
    {"PostgreSQL", "MySQL", "MariaDB", "SQLite"},
    {"MongoDB", "Cassandra", "DynamoDB"},
    {"AWS", "Google Cloud", "Microsoft Azure"},
    {"Docker", "Kubernetes", "Helm"},
    {"PyTorch", "TensorFlow", "Scikit-Learn"},
    {"Pandas", "NumPy", "Apache Spark"},
    {"Git", "GitHub", "GitLab"},
]


class ATSScorer:
    """Production ATS scoring engine with real semantic analysis and signal weighting."""

    DEFAULT_WEIGHTS = {
        "required_skills": 35.0,
        "keyword_coverage": 20.0,
        "experience_match": 15.0,
        "education_match": 10.0,
        "projects_certs": 10.0,
        "structure": 10.0,
    }

    def score(
        self,
        resume_text: str,
        job_description: str,
        weights: Optional[Dict[str, float]] = None,
        job_required_skills: Optional[List[str]] = None,
        job_preferred_skills: Optional[List[str]] = None,
        job_min_experience_years: Optional[int] = None,
    ) -> ScoringResult:
        """Calculate weighted ATS compatibility score between candidate resume and job description."""
        w = weights or self.DEFAULT_WEIGHTS

        # 1. Parse Skills
        candidate_skills = resume_parser.extract_skills(resume_text)
        cand_skills_set = set(candidate_skills)

        if job_required_skills and len(job_required_skills) > 0:
            req_skills = [resume_parser.normalize_skill(s) for s in job_required_skills]
        else:
            req_skills = resume_parser.extract_skills(job_description)

        if job_preferred_skills:
            pref_skills = [resume_parser.normalize_skill(s) for s in job_preferred_skills]
        else:
            pref_skills = []

        matching_skills: List[str] = []
        missing_required: List[str] = []
        missing_preferred: List[str] = []

        partial_credit = 0.0
        for skill in req_skills:
            if skill in cand_skills_set:
                matching_skills.append(skill)
            else:
                missing_required.append(skill)
                # Check skill family similarity for partial credit
                for fam in SKILL_FAMILIES:
                    if skill in fam and any(cs in fam for cs in cand_skills_set):
                        partial_credit += 0.3
                        break

        for skill in pref_skills:
            if skill in cand_skills_set:
                if skill not in matching_skills:
                    matching_skills.append(skill)
            else:
                missing_preferred.append(skill)

        # Calculate skills ratio
        if req_skills:
            raw_match_count = len([s for s in req_skills if s in cand_skills_set])
            skills_ratio = min(1.0, (raw_match_count + partial_credit) / len(req_skills))
        else:
            skills_ratio = 0.85 if candidate_skills else 0.5

        skills_score = round(skills_ratio * w["required_skills"], 1)

        # 2. Keyword Coverage
        jd_keywords = resume_parser.extract_keywords(job_description)
        resume_lower = resume_text.lower()
        matching_keywords: List[str] = []
        missing_keywords: List[str] = []

        for kw in jd_keywords:
            if re.search(r"\b" + re.escape(kw.lower()) + r"\b", resume_lower):
                matching_keywords.append(kw)
            else:
                missing_keywords.append(kw)

        if jd_keywords:
            kw_ratio = len(matching_keywords) / len(jd_keywords)
        else:
            kw_ratio = 0.8

        keyword_score = round(kw_ratio * w["keyword_coverage"], 1)

        # 3. Experience Match
        candidate_years = resume_parser.extract_experience_years(resume_text)
        if job_min_experience_years is not None:
            req_years = float(job_min_experience_years)
        else:
            exp_match = re.search(r"(\d+)\+?\s*(?:years?|yrs?)(?:\s+of)?\s+experience", job_description, re.IGNORECASE)
            req_years = float(exp_match.group(1)) if exp_match else 2.0

        if req_years <= 0:
            exp_ratio = 1.0
        elif candidate_years >= req_years:
            exp_ratio = 1.0
        else:
            # Scale proportionally with a floor for relevant entry skills
            exp_ratio = max(0.4, candidate_years / req_years)

        experience_score = round(exp_ratio * w["experience_match"], 1)

        # 4. Education Match
        edu_ratio = 0.7  # standard baseline
        degree_in_jd = bool(re.search(r"(?i)\b(bachelor|master|phd|degree|computer science|engineering)\b", job_description))
        degrees_in_resume = resume_parser.extract_education(resume_text)

        if degree_in_jd:
            if degrees_in_resume:
                edu_ratio = 1.0
            else:
                edu_ratio = 0.5
        else:
            edu_ratio = 0.9 if degrees_in_resume else 0.8

        education_score = round(edu_ratio * w["education_match"], 1)

        # 5. Projects & Certifications
        sections = resume_parser.extract_sections(resume_text)
        proj_ratio = 0.5
        if "projects" in sections:
            proj_ratio += 0.3
        if "certifications" in sections:
            proj_ratio += 0.2

        projects_score = round(min(1.0, proj_ratio) * w["projects_certs"], 1)

        # 6. Structure & Formatting
        struct_info = resume_parser.check_resume_structure(resume_text)
        formatting_warnings: List[str] = struct_info.get("warnings", [])

        struct_ratio = 1.0
        if not struct_info.get("has_email"):
            struct_ratio -= 0.2
        if not struct_info.get("has_phone"):
            struct_ratio -= 0.2
        if struct_info.get("word_count", 0) < 200:
            struct_ratio -= 0.3
        elif struct_info.get("word_count", 0) > 1500:
            struct_ratio -= 0.1

        structure_score = round(max(0.2, struct_ratio) * w["structure"], 1)

        # Total ATS Score
        total_score = round(
            skills_score + keyword_score + experience_score + education_score + projects_score + structure_score,
            1,
        )
        total_score = min(100.0, max(0.0, total_score))

        # 7. Actionable Suggestions
        suggestions: List[Dict[str, Any]] = []

        for skill in missing_required[:4]:
            suggestions.append({
                "category": "skills",
                "priority": "high",
                "text": f"Add direct proof or hands-on experience with required skill '{skill}'.",
            })

        for kw in missing_keywords[:3]:
            suggestions.append({
                "category": "keywords",
                "priority": "medium",
                "text": f"Incorporate relevant domain keyword '{kw}' within your project or experience bullet points.",
            })

        if candidate_years < req_years:
            suggestions.append({
                "category": "experience",
                "priority": "medium",
                "text": f"Role targets {int(req_years)} years of experience. Highlight relevant internships, open-source work, or extensive personal projects.",
            })

        for warn in formatting_warnings:
            suggestions.append({
                "category": "formatting",
                "priority": "low" if "LinkedIn" in warn else "high",
                "text": warn,
            })

        # Enrich skills/keywords/suggestions with Google Gemini if configured (falls back cleanly)
        ai_eval = evaluate_ats_with_gemini(
            resume_text=resume_text,
            job_description=job_description,
            matching_skills=matching_skills,
            missing_required_skills=missing_required,
            missing_keywords=missing_keywords,
            total_score=total_score,
        )
        if ai_eval:
            # Merge verified skills & keywords without dropping deterministic detections
            resume_lower_check = resume_text.lower()
            jd_lower_check = job_description.lower()

            for s in ai_eval.detected_skills:
                norm_s = resume_parser.normalize_skill(s)
                if norm_s and s.lower() in resume_lower_check and norm_s not in candidate_skills:
                    candidate_skills.append(norm_s)

            for s in ai_eval.missing_skills:
                norm_s = resume_parser.normalize_skill(s)
                if (
                    norm_s
                    and s.lower() in jd_lower_check
                    and s.lower() not in resume_lower_check
                    and norm_s not in missing_required
                    and norm_s not in matching_skills
                ):
                    missing_required.append(norm_s)

            for kw in ai_eval.detected_keywords:
                if kw and kw.lower() in resume_lower_check and kw not in matching_keywords:
                    matching_keywords.append(kw)

            for kw in ai_eval.missing_keywords:
                if (
                    kw
                    and kw.lower() in jd_lower_check
                    and kw.lower() not in resume_lower_check
                    and kw not in missing_keywords
                    and kw not in matching_keywords
                ):
                    missing_keywords.append(kw)

            ai_suggestions = [
                {"category": s.category, "priority": s.priority, "text": s.text.strip()}
                for s in ai_eval.suggestions[:5]
                if s.text.strip()
            ]
            if ai_suggestions:
                suggestions = ai_suggestions

        return ScoringResult(
            total_score=total_score,
            skills_score=skills_score,
            keyword_score=keyword_score,
            experience_score=experience_score,
            education_score=education_score,
            projects_score=projects_score,
            structure_score=structure_score,
            matching_skills=matching_skills,
            missing_required_skills=missing_required,
            missing_preferred_skills=missing_preferred,
            matching_keywords=matching_keywords[:15],
            missing_keywords=missing_keywords[:15],
            formatting_warnings=formatting_warnings,
            suggestions=suggestions,
            extracted_candidate_skills=candidate_skills,
        )


ats_scorer = ATSScorer()
