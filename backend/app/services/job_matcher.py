import re
from dataclasses import dataclass, field
from datetime import date, datetime
from typing import List, Dict, Any, Optional, Set
from uuid import UUID
from app.services.resume_parser import resume_parser


@dataclass
class JobMatch:
    job_id: UUID
    job: Any
    match_percentage: float
    matching_skills: List[str]
    missing_skills: List[str]
    explanation: str
    component_scores: Dict[str, float] = field(default_factory=dict)


class JobMatcher:
    """Intelligent job-to-candidate recommendation engine."""

    EXPERIENCE_ORDER = {
        "entry": 1,
        "mid": 2,
        "senior": 3,
        "lead": 4,
        "executive": 5,
        "any": 0,
    }

    def calculate_match(
        self,
        seeker_profile: Optional[Any],
        resume_text: Optional[str],
        job: Any,
    ) -> JobMatch:
        """Compute multidimensional compatibility score between candidate profile and a job opening."""
        # 1. Skill Overlap (40%)
        candidate_skills: Set[str] = set()

        if seeker_profile and getattr(seeker_profile, "skills", None):
            for s in seeker_profile.skills:
                candidate_skills.add(resume_parser.normalize_skill(s))

        if resume_text:
            extracted_from_resume = resume_parser.extract_skills(resume_text)
            candidate_skills.update(extracted_from_resume)

        job_required: List[str] = [
            resume_parser.normalize_skill(s) for s in (getattr(job, "required_skills", None) or [])
        ]
        job_preferred: List[str] = [
            resume_parser.normalize_skill(s) for s in (getattr(job, "preferred_skills", None) or [])
        ]

        all_job_skills = job_required + [s for s in job_preferred if s not in job_required]

        matching_skills = [s for s in all_job_skills if s in candidate_skills]
        missing_skills = [s for s in all_job_skills if s not in candidate_skills]

        if all_job_skills:
            skill_ratio = len(matching_skills) / len(all_job_skills)
        else:
            skill_ratio = 0.7 if candidate_skills else 0.4

        skills_component = round(min(1.0, skill_ratio) * 40.0, 1)

        # 2. Experience Level Match (20%)
        seeker_level = getattr(seeker_profile, "experience_level", None)
        seeker_level_val = getattr(seeker_level, "value", str(seeker_level or "mid")).lower()

        job_level = getattr(job, "experience_level", None)
        job_level_val = getattr(job_level, "value", str(job_level or "mid")).lower()

        if job_level_val == "any" or seeker_level_val == job_level_val:
            exp_component = 20.0
        else:
            seeker_rank = self.EXPERIENCE_ORDER.get(seeker_level_val, 2)
            job_rank = self.EXPERIENCE_ORDER.get(job_level_val, 2)
            rank_diff = abs(seeker_rank - job_rank)
            if rank_diff == 1:
                exp_component = 14.0
            elif rank_diff == 2:
                exp_component = 8.0
            else:
                exp_component = 4.0

        # 3. Location / Remote Preference Match (15%)
        seeker_pref = getattr(seeker_profile, "remote_preference", None)
        seeker_pref_val = getattr(seeker_pref, "value", str(seeker_pref or "flexible")).lower()

        job_mode = getattr(job, "work_mode", None)
        job_mode_val = getattr(job_mode, "value", str(job_mode or "remote")).lower()

        seeker_loc = (getattr(seeker_profile, "location", "") or "").lower()
        job_loc = (getattr(job, "location", "") or "").lower()
        pref_locs = [str(l).lower() for l in (getattr(seeker_profile, "preferred_locations", None) or [])]

        if seeker_pref_val == "flexible" or job_mode_val == "remote" or seeker_pref_val == job_mode_val:
            loc_component = 15.0
        elif seeker_loc and job_loc and (seeker_loc in job_loc or job_loc in seeker_loc):
            loc_component = 15.0
        elif any(pl in job_loc for pl in pref_locs if pl):
            loc_component = 13.0
        else:
            loc_component = 6.0

        # 4. Job Title Similarity (15%)
        seeker_title = (getattr(seeker_profile, "desired_job_title", "") or "").lower()
        job_title = (getattr(job, "title", "") or "").lower()

        if seeker_title and job_title:
            seeker_words = set(re.findall(r"\b\w+\b", seeker_title))
            job_words = set(re.findall(r"\b\w+\b", job_title))
            intersection = seeker_words.intersection(job_words)
            union = seeker_words.union(job_words)
            jaccard = len(intersection) / len(union) if union else 0.5
            title_component = round(max(0.4, jaccard) * 15.0, 1)
        else:
            title_component = 10.0

        # 5. Salary Range Overlap (10%)
        seeker_sal_min = getattr(seeker_profile, "expected_salary_min", None)
        seeker_sal_max = getattr(seeker_profile, "expected_salary_max", None)
        job_sal_min = getattr(job, "salary_min", None)
        job_sal_max = getattr(job, "salary_max", None)

        if not seeker_sal_min or not job_sal_min:
            salary_component = 8.0  # neutral high when salary not constrained
        else:
            s_min = seeker_sal_min
            s_max = seeker_sal_max or s_min * 1.5
            j_min = job_sal_min
            j_max = job_sal_max or j_min * 1.5

            if max(s_min, j_min) <= min(s_max, j_max):
                salary_component = 10.0
            elif s_min <= j_max:
                salary_component = 7.0
            else:
                salary_component = 3.0

        total_match = round(
            min(100.0, skills_component + exp_component + loc_component + title_component + salary_component),
            1,
        )

        match_obj = JobMatch(
            job_id=job.id,
            job=job,
            match_percentage=total_match,
            matching_skills=matching_skills,
            missing_skills=missing_skills,
            explanation="",
            component_scores={
                "skills": skills_component,
                "experience": exp_component,
                "location": loc_component,
                "title": title_component,
                "salary": salary_component,
            },
        )
        match_obj.explanation = self.get_match_explanation(match_obj)
        return match_obj

    def get_match_explanation(self, job_match: JobMatch) -> str:
        """Construct a human-readable explanation of the recommendation score."""
        pct = job_match.match_percentage
        match_count = len(job_match.matching_skills)
        total_skills = match_count + len(job_match.missing_skills)

        skills_str = ", ".join(job_match.matching_skills[:3]) if job_match.matching_skills else "general profile"

        if pct >= 80:
            return (
                f"Excellent {pct}% match! You have {match_count}/{total_skills} required skills "
                f"including {skills_str}, and your experience matches this role well."
            )
        elif pct >= 60:
            return (
                f"Good {pct}% match. You possess key skills like {skills_str}. "
                f"Consider tailoring your resume for missing skills."
            )
        else:
            return (
                f"Moderate {pct}% match based on domain alignment and transferable skills."
            )

    def recommend_jobs(
        self,
        seeker_profile: Optional[Any],
        resume_text: Optional[str],
        jobs_list: List[Any],
        limit: int = 20,
    ) -> List[JobMatch]:
        """Rank and return top job recommendations for candidate."""
        matches = [self.calculate_match(seeker_profile, resume_text, job) for job in jobs_list]
        matches.sort(key=lambda m: m.match_percentage, reverse=True)
        return matches[:limit]

    def sort_jobs(
        self,
        jobs: List[Any],
        sort_by: str = "recent",
        matches_dict: Optional[Dict[UUID, float]] = None,
    ) -> List[Any]:
        """Sort jobs by specified criteria ('best_match', 'recent', 'latest', 'salary', 'deadline', 'match')."""
        # Normalise aliases sent by the frontend
        if sort_by in ("latest",):
            sort_by = "recent"
        if sort_by in ("match",):
            sort_by = "best_match"
        if sort_by == "best_match" and matches_dict:
            return sorted(jobs, key=lambda j: matches_dict.get(j.id, 0.0), reverse=True)
        elif sort_by == "salary":
            return sorted(jobs, key=lambda j: (j.salary_max or j.salary_min or 0), reverse=True)
        elif sort_by == "deadline":
            current_date = date.today()
            return sorted(
                jobs,
                key=lambda j: (j.application_deadline is None, j.application_deadline or current_date),
            )
        else:  # recent
            return sorted(jobs, key=lambda j: j.posted_at or datetime.min, reverse=True)


job_matcher = JobMatcher()
