import re
from datetime import datetime
from typing import List, Dict, Any, Optional, Set, Tuple


# Canonical skill database mapping lower-case search forms to display forms
SKILL_MAP: Dict[str, str] = {
    # Programming Languages
    "python": "Python",
    "javascript": "JavaScript",
    "js": "JavaScript",
    "typescript": "TypeScript",
    "ts": "TypeScript",
    "java": "Java",
    "c++": "C++",
    "cpp": "C++",
    "c#": "C#",
    "csharp": "C#",
    "golang": "Go",
    "go": "Go",
    "rust": "Rust",
    "php": "PHP",
    "ruby": "Ruby",
    "swift": "Swift",
    "kotlin": "Kotlin",
    "dart": "Dart",
    "r": "R",
    "matlab": "MATLAB",
    "scala": "Scala",
    "perl": "Perl",
    "bash": "Bash",
    "shell": "Shell Scripting",
    "powershell": "PowerShell",
    "html": "HTML5",
    "html5": "HTML5",
    "css": "CSS3",
    "css3": "CSS3",
    "sass": "Sass",
    "scss": "SCSS",
    "sql": "SQL",

    # Web & Frontend Frameworks
    "react": "React",
    "reactjs": "React",
    "react.js": "React",
    "next.js": "Next.js",
    "nextjs": "Next.js",
    "vue": "Vue.js",
    "vuejs": "Vue.js",
    "vue.js": "Vue.js",
    "nuxt": "Nuxt.js",
    "angular": "Angular",
    "angularjs": "Angular",
    "svelte": "Svelte",
    "tailwind": "Tailwind CSS",
    "tailwindcss": "Tailwind CSS",
    "bootstrap": "Bootstrap",
    "material-ui": "Material-UI",
    "mui": "Material-UI",
    "redux": "Redux",
    "zustand": "Zustand",
    "webpack": "Webpack",
    "vite": "Vite",

    # Backend Frameworks
    "node": "Node.js",
    "nodejs": "Node.js",
    "node.js": "Node.js",
    "express": "Express.js",
    "expressjs": "Express.js",
    "fastapi": "FastAPI",
    "flask": "Flask",
    "django": "Django",
    "spring": "Spring Boot",
    "spring boot": "Spring Boot",
    "springboot": "Spring Boot",
    ".net": ".NET",
    ".net core": ".NET Core",
    "asp.net": "ASP.NET",
    "ruby on rails": "Ruby on Rails",
    "rails": "Ruby on Rails",
    "laravel": "Laravel",
    "nest.js": "NestJS",
    "nestjs": "NestJS",

    # Databases & Caching
    "postgresql": "PostgreSQL",
    "postgres": "PostgreSQL",
    "mysql": "MySQL",
    "sqlite": "SQLite",
    "mongodb": "MongoDB",
    "redis": "Redis",
    "cassandra": "Cassandra",
    "dynamodb": "DynamoDB",
    "elasticsearch": "Elasticsearch",
    "mariadb": "MariaDB",
    "firebase": "Firebase",
    "supabase": "Supabase",
    "snowflake": "Snowflake",
    "oracle": "Oracle DB",

    # Cloud & DevOps
    "docker": "Docker",
    "kubernetes": "Kubernetes",
    "k8s": "Kubernetes",
    "aws": "AWS",
    "amazon web services": "AWS",
    "gcp": "Google Cloud",
    "google cloud": "Google Cloud",
    "azure": "Microsoft Azure",
    "terraform": "Terraform",
    "ansible": "Ansible",
    "jenkins": "Jenkins",
    "github actions": "GitHub Actions",
    "gitlab ci": "GitLab CI",
    "ci/cd": "CI/CD",
    "cicd": "CI/CD",
    "linux": "Linux",
    "nginx": "Nginx",
    "helm": "Helm",
    "prometheus": "Prometheus",
    "grafana": "Grafana",
    "kafka": "Apache Kafka",
    "rabbitmq": "RabbitMQ",
    "celery": "Celery",
    "airflow": "Apache Airflow",

    # AI, Data Science & Machine Learning
    "machine learning": "Machine Learning",
    "deep learning": "Deep Learning",
    "tensorflow": "TensorFlow",
    "pytorch": "PyTorch",
    "scikit-learn": "Scikit-Learn",
    "sklearn": "Scikit-Learn",
    "pandas": "Pandas",
    "numpy": "NumPy",
    "scipy": "SciPy",
    "matplotlib": "Matplotlib",
    "seaborn": "Seaborn",
    "nlp": "NLP",
    "natural language processing": "NLP",
    "computer vision": "Computer Vision",
    "opencv": "OpenCV",
    "llm": "LLMs",
    "llms": "LLMs",
    "langchain": "LangChain",
    "llamaindex": "LlamaIndex",
    "rag": "RAG",
    "generative ai": "Generative AI",
    "spark": "Apache Spark",
    "pyspark": "PySpark",
    "hadoop": "Hadoop",
    "tableau": "Tableau",
    "power bi": "Power BI",
    "powerbi": "Power BI",
    "excel": "Microsoft Excel",

    # Mobile
    "flutter": "Flutter",
    "react native": "React Native",
    "android": "Android Development",
    "ios": "iOS Development",

    # Design & Product
    "figma": "Figma",
    "ui/ux": "UI/UX Design",
    "ui ux": "UI/UX Design",
    "photoshop": "Photoshop",
    "illustrator": "Illustrator",
    "wireframing": "Wireframing",
    "prototyping": "Prototyping",
    "user research": "User Research",
    "product management": "Product Management",

    # Architecture & Practices
    "microservices": "Microservices",
    "rest api": "REST API",
    "restful": "REST API",
    "graphql": "GraphQL",
    "grpc": "gRPC",
    "websockets": "WebSockets",
    "agile": "Agile",
    "scrum": "Scrum",
    "kanban": "Kanban",
    "jira": "Jira",
    "git": "Git",
    "github": "GitHub",
    "gitlab": "GitLab",
    "unit testing": "Unit Testing",
    "pytest": "PyTest",
    "jest": "Jest",
    "cypress": "Cypress",
    "selenium": "Selenium",
    "system design": "System Design",
    "cybersecurity": "Cybersecurity",
    "oauth": "OAuth 2.0",
    "jwt": "JWT",
}


class ResumeParser:
    """Parser for extracting structured entities and metadata from resume texts."""

    def __init__(self):
        # Sort skills by length descending to match multi-word phrases first
        self.sorted_skill_keys = sorted(SKILL_MAP.keys(), key=lambda s: len(s), reverse=True)

    def normalize_skill(self, skill: str) -> str:
        """Normalize a skill string to its canonical representation."""
        clean = skill.strip().lower()
        return SKILL_MAP.get(clean, skill.strip().title())

    def extract_skills(self, text: str) -> List[str]:
        """Extract all known technical and domain skills from resume text."""
        lower_text = text.lower()
        extracted: Set[str] = set()

        # Match multi-word and boundary-protected skill phrases
        for skill_key in self.sorted_skill_keys:
            # Handle special characters like +, #, . in skill keywords
            pattern = r"(?<![a-zA-Z0-9])" + re.escape(skill_key) + r"(?![a-zA-Z0-9])"
            if re.search(pattern, lower_text):
                extracted.add(SKILL_MAP[skill_key])

        return sorted(list(extracted))

    def extract_keywords(self, text: str) -> List[str]:
        """Extract prominent non-skill keywords (domain terms, metrics, responsibilities)."""
        words = re.findall(r"\b[A-Za-z]{3,}\b", text.lower())
        stopwords = {
            "the", "and", "for", "with", "from", "that", "this", "were", "have", "been",
            "will", "about", "your", "their", "which", "would", "there", "these", "other",
            "into", "more", "also", "some", "time", "over", "only", "work", "role", "team",
            "responsible", "using", "used", "working", "across", "including", "project", "such"
        }

        freq: Dict[str, int] = {}
        for w in words:
            if w not in stopwords and len(w) > 3:
                freq[w] = freq.get(w, 0) + 1

        sorted_words = sorted(freq.items(), key=lambda item: item[1], reverse=True)
        return [word.title() for word, count in sorted_words[:30]]

    def extract_education(self, text: str) -> List[Dict[str, Any]]:
        """Extract education degrees, fields, and graduation years."""
        education_records: List[Dict[str, Any]] = []

        # Find degree patterns
        degree_patterns = [
            r"(?i)\b(ph\.?d|doctorate)\b(?:\s+in\s+([A-Za-z\s]+))?",
            r"(?i)\b(master(?:'s)?(?:\s+of\s+[A-Za-z]+)?|m\.?tech|m\.?s|m\.?sc|mca|mba)\b(?:\s+in\s+([A-Za-z\s]+))?",
            r"(?i)\b(bachelor(?:'s)?(?:\s+of\s+[A-Za-z]+)?|b\.?tech|b\.?s|b\.?sc|bca|bba|b\.?e)\b(?:\s+in\s+([A-Za-z\s]+))?",
        ]

        year_matches = re.findall(r"\b(19\d{2}|20\d{2})\b", text)

        for pat in degree_patterns:
            matches = re.finditer(pat, text)
            for m in matches:
                degree_name = m.group(1).strip()
                field = m.group(2).strip() if len(m.groups()) > 1 and m.group(2) else "Computer Science / General"
                education_records.append({
                    "institution": "University / College",
                    "degree": degree_name.title(),
                    "field": field[:50],
                    "end_year": int(year_matches[-1]) if year_matches else None,
                })

        return education_records[:3]

    def extract_experience_years(self, text: str) -> float:
        """Estimate total years of professional experience from date ranges and mentions."""
        # Check direct mentions: "X+ years of experience"
        direct_match = re.search(r"(\d+(?:\.\d+)?)\+?\s*(?:years?|yrs?)(?:\s+of)?\s+experience", text, re.IGNORECASE)
        if direct_match:
            try:
                return float(direct_match.group(1))
            except ValueError:
                pass

        # Parse date range patterns: YYYY - YYYY or YYYY - Present
        current_year = datetime.utcnow().year
        ranges = re.findall(r"\b(20\d{2}|19\d{2})\s*[-–]\s*(20\d{2}|present|current)\b", text, re.IGNORECASE)

        total_years = 0.0
        parsed_spans = []

        for start_str, end_str in ranges:
            try:
                start = int(start_str)
                end = current_year if end_str.lower() in ("present", "current") else int(end_str)
                if 1980 <= start <= current_year and start <= end:
                    diff = max(0.5, float(end - start))
                    parsed_spans.append((start, end))
                    total_years += diff
            except ValueError:
                continue

        if total_years > 0:
            # Cap at 40 years to avoid anomaly
            return round(min(total_years, 40.0), 1)

        # Default fallback for freshers / unparseable
        return 0.0

    def extract_sections(self, text: str) -> Dict[str, str]:
        """Split resume into identified canonical sections."""
        section_headers = {
            "summary": r"(?i)\b(professional summary|summary|about me|career profile)\b",
            "experience": r"(?i)\b(work experience|experience|employment history|professional experience)\b",
            "education": r"(?i)\b(education|academic background|academics|qualifications)\b",
            "skills": r"(?i)\b(technical skills|skills|core competencies|technologies)\b",
            "projects": r"(?i)\b(projects|key projects|academic projects)\b",
            "certifications": r"(?i)\b(certifications|certificates|licenses)\b",
        }

        indices: List[Tuple[int, str]] = []
        for sec_name, pat in section_headers.items():
            for match in re.finditer(pat, text):
                indices.append((match.start(), sec_name))

        indices.sort(key=lambda x: x[0])
        sections: Dict[str, str] = {}

        if not indices:
            sections["body"] = text
            return sections

        for i in range(len(indices)):
            start_pos, name = indices[i]
            end_pos = indices[i + 1][0] if i + 1 < len(indices) else len(text)
            sections[name] = text[start_pos:end_pos].strip()

        return sections

    def check_resume_structure(self, text: str) -> Dict[str, Any]:
        """Analyze layout and content structural signals."""
        has_email = bool(re.search(r"[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+", text))
        has_phone = bool(re.search(r"(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}", text))
        has_linkedin = bool(re.search(r"linkedin\.com/in/[\w-]+", text, re.IGNORECASE))
        has_github = bool(re.search(r"github\.com/[\w-]+", text, re.IGNORECASE))
        has_portfolio = bool(re.search(r"(portfolio|https?://[\w.-]+\.[a-z]{2,})", text, re.IGNORECASE))

        words = re.findall(r"\b\w+\b", text)
        word_count = len(words)

        sections = self.extract_sections(text)

        # ATS friendliness criteria
        is_single_column_friendly = True
        warnings = []

        if not has_email:
            warnings.append("Missing contact email address.")
        if not has_phone:
            warnings.append("Missing contact phone number.")
        if not has_linkedin:
            warnings.append("Adding a LinkedIn profile URL boosts ATS candidate verification.")
        if word_count < 200:
            warnings.append("Resume is under 200 words, which may lack sufficient detail for ATS parsing.")
        elif word_count > 1500:
            warnings.append("Resume exceeds 1500 words. Consider condensing to 1-2 pages.")

        if "skills" not in sections:
            warnings.append("No dedicated 'Skills' section detected.")
        if "experience" not in sections and "projects" not in sections:
            warnings.append("No 'Experience' or 'Projects' section detected.")
        if "education" not in sections:
            warnings.append("No 'Education' section detected.")

        return {
            "has_contact": has_email or has_phone,
            "has_email": has_email,
            "has_phone": has_phone,
            "has_linkedin": has_linkedin,
            "has_github": has_github,
            "has_portfolio": has_portfolio,
            "is_single_column_friendly": is_single_column_friendly,
            "word_count": word_count,
            "warnings": warnings,
            "detected_section_keys": list(sections.keys()),
        }


resume_parser = ResumeParser()
