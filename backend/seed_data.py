import os
import sys
from datetime import datetime, date, timedelta
import uuid

# Ensure backend root is on sys.path
sys.path.insert(0, os.path.realpath(os.path.dirname(__file__)))

from sqlalchemy import select
from app.database import SessionLocal, Base, engine
from app.models.user import User, UserRole
from app.models.profile import Company, JobSeekerProfile, RecruiterProfile, ProfileExperienceLevel, RemotePreference
from app.models.job import Job, JobSkill, JobStatus, EmploymentType, WorkMode, ExperienceLevel
from app.services.auth_service import hash_password


SAMPLE_JOBS = [
    # -------------------------------------------------------------
    # 1. Software Engineering (5 jobs)
    # -------------------------------------------------------------
    {
        "title": "Senior Python Backend Developer",
        "category": "Software Engineering",
        "description": (
            "We are seeking an experienced and visionary Senior Python Backend Developer to spearhead the architecture "
            "and scaling of our real-time distributed data pipelines and customer-facing APIs. In this role, you will "
            "collaborate directly with product and machine learning teams to design highly resilient, observable microservices.\n\n"
            "You will take full ownership of system reliability, code quality, and asynchronous task execution using "
            "FastAPI, Celery, and PostgreSQL. Our systems process millions of daily transactions, demanding thoughtful "
            "database indexing, distributed caching with Redis, and proactive security hardening.\n\n"
            "The ideal candidate is passionate about clean architecture, test automation, and mentoring junior engineers. "
            "You thrive in an autonomous, agile engineering culture that values curiosity, developer tooling, and shipping "
            "impactful features weekly."
        ),
        "responsibilities": (
            "• Architect and implement robust, test-driven RESTful APIs and background workers using Python 3.11+ and FastAPI.\n"
            "• Optimize PostgreSQL relational queries, write scalable Alembic migrations, and design Redis caching strategies.\n"
            "• Build and maintain automated CI/CD deployment pipelines using GitHub Actions, Docker, and AWS ECS/EKS.\n"
            "• Participate in thorough peer code reviews and establish clean coding standards across the engineering team.\n"
            "• Monitor system telemetry, latency metrics, and error budgets using Prometheus, Grafana, and OpenTelemetry."
        ),
        "required_skills": ["Python", "FastAPI", "PostgreSQL", "Docker", "Redis", "REST API", "Git"],
        "preferred_skills": ["Kubernetes", "AWS", "Celery", "Kafka", "GraphQL"],
        "experience_level": ExperienceLevel.senior,
        "min_experience_years": 4,
        "max_experience_years": 8,
        "location": "San Francisco, CA (or Remote)",
        "work_mode": WorkMode.remote,
        "employment_type": EmploymentType.full_time,
        "salary_min": 140000,
        "salary_max": 185000,
        "salary_currency": "USD",
        "vacancies": 2,
    },
    {
        "title": "Frontend React / TypeScript Engineer",
        "category": "Software Engineering",
        "description": (
            "Join our design-forward core engineering team to craft responsive, intuitive, and lightning-fast web applications "
            "leveraging modern React 18+, TypeScript, and Tailwind CSS. You will translate complex product requirements and Figma "
            "prototypes into pixel-perfect, accessible UI components.\n\n"
            "Performance and user satisfaction are at the heart of our frontend philosophy. You will audit Core Web Vitals, "
            "fine-tune client-side state caching with React Query/Zustand, and establish modular design system components "
            "that power our enterprise dashboards.\n\n"
            "We value engineers who care deeply about usability, subtle micro-interactions, cross-browser compatibility, "
            "and automated component testing using Vitest and Cypress."
        ),
        "responsibilities": (
            "• Build modular, scalable, and fully accessible web interfaces utilizing React, TypeScript, and modern CSS tooling.\n"
            "• Collaborate closely with UX/UI designers to transform Figma wireframes and design systems into reusable components.\n"
            "• Integrate frontend views with REST and GraphQL backend services using React Query and optimistic UI updates.\n"
            "• Conduct automated unit and end-to-end testing with Vitest, React Testing Library, and Cypress.\n"
            "• Continuously optimize web application load performance, bundle sizes, and Core Web Vitals across devices."
        ),
        "required_skills": ["React", "TypeScript", "JavaScript", "HTML5", "CSS3", "Tailwind CSS", "Git"],
        "preferred_skills": ["Next.js", "GraphQL", "Redux", "Jest", "Figma"],
        "experience_level": ExperienceLevel.mid,
        "min_experience_years": 2,
        "max_experience_years": 5,
        "location": "New York, NY",
        "work_mode": WorkMode.hybrid,
        "employment_type": EmploymentType.full_time,
        "salary_min": 110000,
        "salary_max": 145000,
        "salary_currency": "USD",
        "vacancies": 3,
    },
    {
        "title": "Full Stack Software Engineer",
        "category": "Software Engineering",
        "description": (
            "TechVision Inc is seeking a versatile Full Stack Software Engineer to build end-to-end features spanning "
            "rich interactive client applications and high-throughput server backends. You will work across the entire "
            "technology stack, from relational data modeling to polished user interfaces.\n\n"
            "In this fast-paced environment, you will participate in product discovery, architect API contracts, implement "
            "business logic, and verify customer impact using telemetry and telemetry flags. You will also participate in "
            "on-call rotations and champion automated testing.\n\n"
            "If you enjoy touching every layer of modern software development and taking features from conceptualization to "
            "production launch, this role is tailored for you."
        ),
        "responsibilities": (
            "• Develop end-to-end web features using Node.js/Python microservices and modern React frontends.\n"
            "• Model relational schemas in PostgreSQL and configure NoSQL datastores for unstructured event logging.\n"
            "• Write comprehensive unit, integration, and contract tests to safeguard continuous deployments.\n"
            "• Build reusable component libraries and optimize API serialization latency.\n"
            "• Collaborate with product managers and cross-functional teams in standard bi-weekly sprint planning."
        ),
        "required_skills": ["JavaScript", "TypeScript", "Python", "React", "Node.js", "SQL", "Git"],
        "preferred_skills": ["Docker", "PostgreSQL", "AWS", "Next.js", "Redis"],
        "experience_level": ExperienceLevel.mid,
        "min_experience_years": 3,
        "max_experience_years": 6,
        "location": "Austin, TX",
        "work_mode": WorkMode.hybrid,
        "employment_type": EmploymentType.full_time,
        "salary_min": 120000,
        "salary_max": 155000,
        "salary_currency": "USD",
        "vacancies": 2,
    },
    {
        "title": "DevOps & Cloud Infrastructure Engineer",
        "category": "Software Engineering",
        "description": (
            "We are hiring a dedicated DevOps Engineer to scale, secure, and automate our multi-region AWS cloud infrastructure. "
            "You will be the guardian of infrastructure-as-code, reliability engineering, and continuous integration pipelines.\n\n"
            "Our engineering team relies heavily on containerization, Kubernetes clusters, and automated blue-green deployments. "
            "You will work alongside developers to streamline local environments, optimize build times, and eliminate production "
            "bottlenecks.\n\n"
            "You will also champion security compliance, secret management, disaster recovery drills, and cost optimization "
            "across our cloud infrastructure fleet."
        ),
        "responsibilities": (
            "• Codify and maintain cloud infrastructure using Terraform, Helm charts, and AWS CloudFormation.\n"
            "• Manage production Kubernetes clusters (EKS), ingress controllers, and auto-scaling node groups.\n"
            "• Design and maintain CI/CD pipelines via GitHub Actions and ArgoCD for automated zero-downtime releases.\n"
            "• Implement unified logging, alerting, and distributed tracing with Prometheus, Grafana, and Loki.\n"
            "• Conduct security vulnerability scans, enforce IAM least-privilege policies, and automate backup verification."
        ),
        "required_skills": ["AWS", "Docker", "Kubernetes", "Terraform", "CI/CD", "Linux", "Bash"],
        "preferred_skills": ["Ansible", "Python", "Prometheus", "Grafana", "Helm"],
        "experience_level": ExperienceLevel.senior,
        "min_experience_years": 5,
        "max_experience_years": 10,
        "location": "Seattle, WA (or Remote)",
        "work_mode": WorkMode.remote,
        "employment_type": EmploymentType.full_time,
        "salary_min": 145000,
        "salary_max": 190000,
        "salary_currency": "USD",
        "vacancies": 1,
    },
    {
        "title": "Mobile App Developer (Flutter / React Native)",
        "category": "Software Engineering",
        "description": (
            "We are looking for a skilled Mobile App Developer to build beautiful, highly responsive iOS and Android apps "
            "that serve hundreds of thousands of active job seekers and recruiters worldwide.\n\n"
            "You will collaborate with backend teams to consume streaming REST/WebSockets endpoints, design offline-first "
            "local storage caching, and deliver smooth 60fps mobile animations. You will also oversee Google Play and "
            "Apple App Store release pipelines.\n\n"
            "The ideal candidate takes pride in mobile UI craftsmanship, respects platform-specific human interface guidelines, "
            "and has hands-on experience optimizing battery consumption and network efficiency."
        ),
        "responsibilities": (
            "• Architect and publish cross-platform mobile applications using Flutter or React Native.\n"
            "• Integrate secure authentication (OAuth 2.0, biometric login) and push notifications via Firebase Cloud Messaging.\n"
            "• Implement offline caching and optimistic UI updates using local SQLite / Hive / WatermelonDB datastores.\n"
            "• Manage release pipelines, test flights, and compliance guidelines for Apple App Store and Google Play Console.\n"
            "• Troubleshoot native platform bridges and debug crashes with Sentry and Firebase Crashlytics."
        ),
        "required_skills": ["Flutter", "React Native", "JavaScript", "Dart", "REST API", "Git", "Mobile"],
        "preferred_skills": ["iOS Development", "Android Development", "Firebase", "TypeScript", "GraphQL"],
        "experience_level": ExperienceLevel.mid,
        "min_experience_years": 2,
        "max_experience_years": 5,
        "location": "Los Angeles, CA",
        "work_mode": WorkMode.hybrid,
        "employment_type": EmploymentType.full_time,
        "salary_min": 115000,
        "salary_max": 150000,
        "salary_currency": "USD",
        "vacancies": 2,
    },

    # -------------------------------------------------------------
    # 2. Data Science & AI (4 jobs)
    # -------------------------------------------------------------
    {
        "title": "Senior Machine Learning Engineer (NLP / LLMs)",
        "category": "Data Science / AI",
        "description": (
            "Join our core AI research and engineering team to develop state-of-the-art Natural Language Processing models, "
            "fine-tune Large Language Models (LLMs), and build production retrieval-augmented generation (RAG) architectures.\n\n"
            "Your models will directly power our resume parsing algorithms, semantic candidate matching, and automated "
            "interview synthesis. You will work on low-latency model inference, quantization, vector embeddings, and evaluation.\n\n"
            "We offer massive computational resources, clean labeled proprietary datasets, and an environment that bridges "
            "bleeding-edge machine learning research with mission-critical production systems."
        ),
        "responsibilities": (
            "• Research, fine-tune, and deploy transformer-based NLP and LLM models using PyTorch and Hugging Face.\n"
            "• Construct and optimize semantic search vector indexes with Milvus, Pinecone, or PostgreSQL pgvector.\n"
            "• Design production RAG pipelines with robust hallucination evaluation frameworks and prompt telemetry.\n"
            "• Optimize deep learning inference throughput using ONNX Runtime, TensorRT, and vLLM.\n"
            "• Partner with backend engineers to deploy model inference endpoints via high-throughput FastAPI services."
        ),
        "required_skills": ["Python", "PyTorch", "Machine Learning", "NLP", "LLMs", "Scikit-Learn", "FastAPI"],
        "preferred_skills": ["LangChain", "RAG", "Docker", "AWS", "Deep Learning"],
        "experience_level": ExperienceLevel.senior,
        "min_experience_years": 4,
        "max_experience_years": 9,
        "location": "San Francisco, CA",
        "work_mode": WorkMode.hybrid,
        "employment_type": EmploymentType.full_time,
        "salary_min": 160000,
        "salary_max": 210000,
        "salary_currency": "USD",
        "vacancies": 2,
    },
    {
        "title": "Data Scientist - Predictive Analytics",
        "category": "Data Science / AI",
        "description": (
            "We are seeking an analytical and business-minded Data Scientist to turn billions of hiring data points into "
            "actionable predictive insights, market compensation benchmarks, and retention forecasting models.\n\n"
            "In this role, you will apply rigorous statistical testing, feature engineering, and supervised machine learning "
            "techniques to forecast talent supply trends, hiring cycle durations, and candidate-job affinity.\n\n"
            "You will communicate directly with executive leadership, translating nuanced mathematical findings into intuitive "
            "dashboards, executive slide decks, and product features."
        ),
        "responsibilities": (
            "• Develop predictive machine learning models using Scikit-Learn, LightGBM, and XGBoost.\n"
            "• Cleanse, transform, and aggregate complex datasets from Snowflake and BigQuery using SQL and Pandas.\n"
            "• Design and evaluate controlled A/B experiments to measure the efficacy of recommendation algorithm updates.\n"
            "• Build interactive data visualization dashboards in Tableau and Streamlit for executive stakeholders.\n"
            "• Document statistical methodologies and present findings during quarterly business reviews."
        ),
        "required_skills": ["Python", "SQL", "Pandas", "NumPy", "Scikit-Learn", "Machine Learning", "Data Analysis"],
        "preferred_skills": ["Tableau", "Tableau", "Snowflake", "Deep Learning", "R"],
        "experience_level": ExperienceLevel.mid,
        "min_experience_years": 3,
        "max_experience_years": 6,
        "location": "Chicago, IL (or Remote)",
        "work_mode": WorkMode.remote,
        "employment_type": EmploymentType.full_time,
        "salary_min": 125000,
        "salary_max": 160000,
        "salary_currency": "USD",
        "vacancies": 1,
    },
    {
        "title": "Data Engineer (Spark / Airflow)",
        "category": "Data Science / AI",
        "description": (
            "TechVision Inc is looking for an experienced Data Engineer to design, build, and maintain our petabyte-scale "
            "data lakehouse and real-time event streaming pipelines.\n\n"
            "You will design reliable ETL/ELT pipelines using Apache Spark, Kafka, and Apache Airflow, feeding structured "
            "data into analytics warehouses and ML feature stores. Data quality, schema evolution, and SLA adherence "
            "will be your guiding metrics.\n\n"
            "You will work in close partnership with BI analysts, data scientists, and software engineers to democratize "
            "data access across the enterprise."
        ),
        "responsibilities": (
            "• Author distributed batch and streaming data processing jobs using PySpark, Scala, and Apache Kafka.\n"
            "• Orchestrate complex DAG workflows and dependency trees with Apache Airflow.\n"
            "• Implement automated data quality checks, schema validation, and anomaly alerting via Great Expectations.\n"
            "• Optimize analytical queries, partitioning schemes, and storage formats (Parquet, Iceberg) in Snowflake/S3.\n"
            "• Maintain high reliability and continuous monitoring across all data pipelines and lakehouse ingestion jobs."
        ),
        "required_skills": ["Python", "SQL", "Apache Spark", "Airflow", "Kafka", "Data Engineering", "PostgreSQL"],
        "preferred_skills": ["Snowflake", "AWS", "Docker", "Databricks", "Hadoop"],
        "experience_level": ExperienceLevel.senior,
        "min_experience_years": 4,
        "max_experience_years": 8,
        "location": "Boston, MA",
        "work_mode": WorkMode.onsite,
        "employment_type": EmploymentType.full_time,
        "salary_min": 135000,
        "salary_max": 175000,
        "salary_currency": "USD",
        "vacancies": 2,
    },
    {
        "title": "Computer Vision Engineer",
        "category": "Data Science / AI",
        "description": (
            "We are searching for a Computer Vision Engineer to expand our document processing, ID verification, and "
            "automated optical character recognition (OCR) systems.\n\n"
            "You will build deep learning architectures capable of extracting complex tabular data, parsing multi-column "
            "formatted PDFs, detecting document tampering, and resolving scanned image distortions.\n\n"
            "This role offers the opportunity to publish original work, patent novel vision processing pipelines, and deploy "
            "real-time vision models that process millions of candidate documents each month."
        ),
        "responsibilities": (
            "• Train and fine-tune convolutional neural networks and vision transformers (ViT) for document layout analysis.\n"
            "• Implement high-accuracy OCR pipelines combining Tesseract, OpenCV, and modern attention-based recognizers.\n"
            "• Build synthetic data generation pipelines to train models on rare document artifacts and skewed scans.\n"
            "• Benchmark and accelerate model inference on GPU nodes using TensorRT and Triton Inference Server.\n"
            "• Collaborate with product managers to ship document fraud detection and photo verification features."
        ),
        "required_skills": ["Python", "PyTorch", "Computer Vision", "OpenCV", "Deep Learning", "TensorFlow"],
        "preferred_skills": ["Docker", "Linux", "FastAPI", "AWS", "C++"],
        "experience_level": ExperienceLevel.mid,
        "min_experience_years": 3,
        "max_experience_years": 6,
        "location": "San Jose, CA",
        "work_mode": WorkMode.hybrid,
        "employment_type": EmploymentType.full_time,
        "salary_min": 140000,
        "salary_max": 180000,
        "salary_currency": "USD",
        "vacancies": 1,
    },

    # -------------------------------------------------------------
    # 3. Product Management (3 jobs)
    # -------------------------------------------------------------
    {
        "title": "Senior Product Manager - AI & Recommendation Systems",
        "category": "Product Management",
        "description": (
            "Are you excited to shape the future of AI-driven talent acquisition? We are seeking a Senior Product Manager "
            "to lead our core ATS scoring algorithms and candidate job recommendation engine.\n\n"
            "In this role, you will bridge machine learning research, user feedback, and enterprise business goals. "
            "You will define product roadmaps, prioritize feature backlogs, author detailed PRDs, and champion fair, "
            "unbiased algorithmic matching.\n\n"
            "You will partner closely with engineering leads, data scientists, UX researchers, and enterprise customers "
            "to ensure our AI features deliver measurable recruitment acceleration and delight."
        ),
        "responsibilities": (
            "• Own product roadmap, strategy, and quarterly OKRs for AI recommendations and ATS parsing features.\n"
            "• Conduct extensive user discovery interviews with Fortune 500 recruiters and candidate focus groups.\n"
            "• Formulate rigorous acceptance criteria and PRDs in collaboration with ML scientists and engineers.\n"
            "• Track product funnel conversion, candidate response rates, and feature adoption using Mixpanel and SQL.\n"
            "• Partner with legal and ethics compliance teams to uphold algorithmic transparency and AI governance."
        ),
        "required_skills": ["Product Management", "Agile", "Scrum", "Jira", "SQL", "Data Analysis"],
        "preferred_skills": ["Machine Learning", "Figma", "A/B Testing", "User Research", "Python"],
        "experience_level": ExperienceLevel.senior,
        "min_experience_years": 5,
        "max_experience_years": 9,
        "location": "New York, NY (or Remote)",
        "work_mode": WorkMode.remote,
        "employment_type": EmploymentType.full_time,
        "salary_min": 150000,
        "salary_max": 195000,
        "salary_currency": "USD",
        "vacancies": 1,
    },
    {
        "title": "Technical Product Manager - Integrations & API",
        "category": "Product Management",
        "description": (
            "TechVision Inc is seeking a Technical Product Manager to lead our developer platform, public API, and "
            "third-party HRIS/ATS ecosystem integrations (Workday, Greenhouse, Lever, BambooHR).\n\n"
            "You will sit at the intersection of enterprise architecture and strategic business development. You will write "
            "comprehensive API specifications, design webhook payload contracts, and maintain top-tier developer documentation.\n\n"
            "If you have an engineering background and thrive in technical discussions with enterprise architects while "
            "delivering frictionless developer experiences, this is the ideal opportunity."
        ),
        "responsibilities": (
            "• Define vision and technical specifications for public REST/GraphQL APIs, OAuth protocols, and webhooks.\n"
            "• Lead integration roadmap connecting SmartHire AI with major HRIS and enterprise recruitment ecosystems.\n"
            "• Partner with engineering to monitor API uptime, rate limits, latency SLAs, and backward compatibility.\n"
            "• Author developer portal documentation, SDK guides, and interactive sandbox environments.\n"
            "• Support solutions engineering and enterprise sales teams on complex technical customer calls."
        ),
        "required_skills": ["Product Management", "REST API", "System Design", "Agile", "Jira", "SQL"],
        "preferred_skills": ["GraphQL", "Postman", "OAuth 2.0", "Python", "Microservices"],
        "experience_level": ExperienceLevel.mid,
        "min_experience_years": 3,
        "max_experience_years": 6,
        "location": "Denver, CO",
        "work_mode": WorkMode.hybrid,
        "employment_type": EmploymentType.full_time,
        "salary_min": 130000,
        "salary_max": 165000,
        "salary_currency": "USD",
        "vacancies": 1,
    },
    {
        "title": "Associate Product Manager - Candidate Experience",
        "category": "Product Management",
        "description": (
            "We are seeking an ambitious Associate Product Manager (APM) to help reinvent the candidate job search, "
            "application tracking, and resume enhancement journey.\n\n"
            "You will collaborate with senior product mentors to conduct usability tests, analyze behavioral funnels, "
            "write clear user stories, and launch iterative improvements that make finding a dream job intuitive and rewarding.\n\n"
            "This is a high-growth role with mentorship, real ownership of customer-facing features, and direct exposure "
            "to product-led growth mechanics."
        ),
        "responsibilities": (
            "• Analyze user behavior, drop-off funnels, and application completion rates using Amplitude and SQL.\n"
            "• Coordinate with design and engineering teams to ship weekly UX iterations and mobile enhancements.\n"
            "• Write concise user stories, manage backlog triage, and coordinate sprint kickoff meetings.\n"
            "• Synthesize customer support tickets and user feedback into actionable bug fixes and feature requests.\n"
            "• Assist in conducting competitive market analysis and tracking talent recruitment trends."
        ),
        "required_skills": ["Product Management", "Agile", "User Research", "Jira", "Data Analysis"],
        "preferred_skills": ["SQL", "Figma", "Scrum", "Wireframing"],
        "experience_level": ExperienceLevel.entry,
        "min_experience_years": 1,
        "max_experience_years": 3,
        "location": "Austin, TX",
        "work_mode": WorkMode.onsite,
        "employment_type": EmploymentType.full_time,
        "salary_min": 85000,
        "salary_max": 110000,
        "salary_currency": "USD",
        "vacancies": 2,
    },

    # -------------------------------------------------------------
    # 4. Design (3 jobs)
    # -------------------------------------------------------------
    {
        "title": "Lead UI/UX Product Designer",
        "category": "Design",
        "description": (
            "We are looking for an exceptional Lead UI/UX Product Designer to establish the visual identity, interaction design, "
            "and user experience across our desktop and mobile talent acquisition suite.\n\n"
            "You will take complex recruiting workflows—such as interview scheduling, ATS scoring rubrics, and candidate "
            "comparisons—and turn them into elegant, frictionless, and delight-inducing interfaces.\n\n"
            "You will maintain our Figma design system, conduct user research sessions, mentor junior designers, and advocate "
            "for world-class aesthetic standards across every touchpoint."
        ),
        "responsibilities": (
            "• Lead product design from conceptual sketches to high-fidelity, interactive prototypes in Figma.\n"
            "• Maintain, evolve, and document our comprehensive multi-platform design tokens and component system.\n"
            "• Plan and facilitate user research, contextual inquiries, and usability testing with candidate cohorts.\n"
            "• Partner closely with frontend engineers to guarantee design integrity during code implementation.\n"
            "• Set accessibility (WCAG 2.1 AA) and responsive typography benchmarks across all product surfaces."
        ),
        "required_skills": ["UI/UX Design", "Figma", "Prototyping", "Wireframing", "User Research"],
        "preferred_skills": ["HTML5", "CSS3", "Design Systems", "Photoshop", "Illustrator"],
        "experience_level": ExperienceLevel.lead,
        "min_experience_years": 6,
        "max_experience_years": 12,
        "location": "San Francisco, CA (or Remote)",
        "work_mode": WorkMode.remote,
        "employment_type": EmploymentType.full_time,
        "salary_min": 155000,
        "salary_max": 195000,
        "salary_currency": "USD",
        "vacancies": 1,
    },
    {
        "title": "Visual & Graphic Designer - Marketing",
        "category": "Design",
        "description": (
            "TechVision Inc is seeking a creative Visual & Graphic Designer to spearhead our brand identity, marketing assets, "
            "social media campaigns, and product launch collateral.\n\n"
            "You will collaborate with our marketing and product teams to translate our mission into striking illustrations, "
            "interactive web landing pages, motion graphics, and conference booth experiences.\n\n"
            "If you have an eye for modern typography, color harmony, vector illustration, and brand storytelling, we want "
            "to see your portfolio."
        ),
        "responsibilities": (
            "• Produce captivating graphics, illustrations, and digital ads for web campaigns and paid social channels.\n"
            "• Design marketing landing pages, case studies, whitepapers, and presentation decks for enterprise sales.\n"
            "• Maintain brand consistency across all customer acquisition channels, digital media, and physical swag.\n"
            "• Create short motion graphic animations and product explainer visuals using Adobe After Effects.\n"
            "• Collaborate with copywriters and marketing strategists to optimize visual click-through rates."
        ),
        "required_skills": ["Photoshop", "Illustrator", "Figma", "Visual Design", "Typography"],
        "preferred_skills": ["Motion Graphics", "After Effects", "Blender", "HTML5", "CSS3"],
        "experience_level": ExperienceLevel.mid,
        "min_experience_years": 2,
        "max_experience_years": 5,
        "location": "Atlanta, GA",
        "work_mode": WorkMode.hybrid,
        "employment_type": EmploymentType.full_time,
        "salary_min": 85000,
        "salary_max": 115000,
        "salary_currency": "USD",
        "vacancies": 1,
    },
    {
        "title": "Product Designer - Design Systems",
        "category": "Design",
        "description": (
            "We are looking for a systems-focused Product Designer to build, maintain, and scale our enterprise design "
            "system from the ground up.\n\n"
            "You will define core tokens, auto-layout variants, interactive micro-states, and governance guidelines that "
            "empower our cross-functional teams to design and build cohesive interfaces at scale.\n\n"
            "You possess deep expertise in Figma component architecture, token synchronization, accessibility standards, "
            "and developer handoff processes."
        ),
        "responsibilities": (
            "• Architect and publish reusable Figma components with comprehensive variant states and token bindings.\n"
            "• Collaborate with frontend engineers to synchronize design tokens with React and Tailwind codebases.\n"
            "• Write comprehensive design documentation, usage guidelines, and accessibility dos-and-don'ts.\n"
            "• Conduct regular design audits across shipping features to identify inconsistencies and tech debt.\n"
            "• Host office hours and design reviews to train product designers and engineers on system adoption."
        ),
        "required_skills": ["Figma", "UI/UX Design", "Design Systems", "Prototyping", "Wireframing"],
        "preferred_skills": ["CSS3", "HTML5", "TypeScript", "React", "User Research"],
        "experience_level": ExperienceLevel.mid,
        "min_experience_years": 3,
        "max_experience_years": 6,
        "location": "Seattle, WA",
        "work_mode": WorkMode.hybrid,
        "employment_type": EmploymentType.full_time,
        "salary_min": 115000,
        "salary_max": 145000,
        "salary_currency": "USD",
        "vacancies": 1,
    },

    # -------------------------------------------------------------
    # 5. Marketing (3 jobs)
    # -------------------------------------------------------------
    {
        "title": "Head of Growth & Performance Marketing",
        "category": "Marketing",
        "description": (
            "We are seeking an experienced Head of Growth & Performance Marketing to lead our multi-channel user acquisition, "
            "conversion rate optimization (CRO), and customer lifecycle marketing strategies.\n\n"
            "You will control a substantial paid media budget, orchestrate SEO campaigns, manage influencer partnerships, "
            "and continuously run experiments to accelerate candidate sign-ups and recruiter inbound leads.\n\n"
            "This role requires deep expertise in data analytics, CAC/LTV modeling, attribution modeling, and creative experimentation."
        ),
        "responsibilities": (
            "• Own full-funnel customer acquisition strategy across Google Ads, LinkedIn, Meta, SEO, and affiliate networks.\n"
            "• Build and optimize lifecycle email/push onboarding sequences to maximize candidate engagement.\n"
            "• Manage growth budget allocation, ROI forecasting, and weekly CAC/LTV reporting to the executive team.\n"
            "• Design high-velocity landing page A/B tests to optimize conversion rates from organic and paid traffic.\n"
            "• Manage a talented internal marketing team and external specialized digital agencies."
        ),
        "required_skills": ["Marketing", "Data Analysis", "SEO", "Google Analytics", "A/B Testing"],
        "preferred_skills": ["SQL", "Excel", "Tableau", "Product Management"],
        "experience_level": ExperienceLevel.lead,
        "min_experience_years": 6,
        "max_experience_years": 12,
        "location": "New York, NY (or Remote)",
        "work_mode": WorkMode.remote,
        "employment_type": EmploymentType.full_time,
        "salary_min": 150000,
        "salary_max": 195000,
        "salary_currency": "USD",
        "vacancies": 1,
    },
    {
        "title": "Content Marketing & SEO Specialist",
        "category": "Marketing",
        "description": (
            "TechVision Inc is looking for a Content Marketing & SEO Specialist to tell compelling recruitment stories, "
            "author authoritative career advice blogs, and drive organic inbound search traffic to our platform.\n\n"
            "You will research high-intent keywords, conduct technical SEO audits, interview industry thought leaders, "
            "and write in-depth guides that establish SmartHire AI as the premier destination for talent acquisition.\n\n"
            "If you have outstanding writing craft, an obsession with keyword rankings, and an understanding of B2B SaaS "
            "marketing funnels, we would love to connect."
        ),
        "responsibilities": (
            "• Research, write, and publish high-quality long-form blog articles, white papers, and career guides.\n"
            "• Execute on-page and off-page SEO optimization strategies, schema markup, and backlink outreach.\n"
            "• Monitor keyword rankings, organic traffic growth, and engagement metrics via Google Search Console and Ahrefs.\n"
            "• Interview recruiters, hiring managers, and career coaches to author authoritative case studies.\n"
            "• Repurpose long-form content into engaging social media snippets and newsletter editions."
        ),
        "required_skills": ["Content Writing", "SEO", "Marketing", "Copywriting", "Google Analytics"],
        "preferred_skills": ["WordPress", "Social Media", "Figma", "Ahrefs"],
        "experience_level": ExperienceLevel.mid,
        "min_experience_years": 2,
        "max_experience_years": 5,
        "location": "Chicago, IL",
        "work_mode": WorkMode.hybrid,
        "employment_type": EmploymentType.full_time,
        "salary_min": 75000,
        "salary_max": 105000,
        "salary_currency": "USD",
        "vacancies": 1,
    },
    {
        "title": "Product Marketing Manager (PMM)",
        "category": "Marketing",
        "description": (
            "We are seeking a strategic Product Marketing Manager to craft product positioning, sales enablement materials, "
            "and go-to-market (GTM) launch campaigns for our enterprise recruiter platform.\n\n"
            "You will be the voice of the market within our company, translating technical capabilities into compelling value "
            "propositions that resonate with Chief Human Resources Officers (CHROs) and Talent Acquisition leaders.\n\n"
            "You will own competitive intelligence, packaging, sales decks, customer advisory councils, and feature launch playbooks."
        ),
        "responsibilities": (
            "• Formulate core positioning, messaging matrices, and buyer personas for enterprise recruitment buyers.\n"
            "• Orchestrate cross-functional go-to-market launches for flagship AI scoring and integration features.\n"
            "• Arm enterprise account executives with high-converting pitch decks, battle cards, and ROI calculators.\n"
            "• Conduct win/loss interviews to extract actionable product and sales feedback.\n"
            "• Speak at industry webinars and represent SmartHire AI at prominent HR technology conferences."
        ),
        "required_skills": ["Product Marketing", "Go-To-Market", "Marketing", "Content Strategy", "Competitive Analysis"],
        "preferred_skills": ["Sales Enablement", "HubSpot", "Data Analysis", "Public Speaking"],
        "experience_level": ExperienceLevel.senior,
        "min_experience_years": 4,
        "max_experience_years": 8,
        "location": "Boston, MA",
        "work_mode": WorkMode.hybrid,
        "employment_type": EmploymentType.full_time,
        "salary_min": 125000,
        "salary_max": 160000,
        "salary_currency": "USD",
        "vacancies": 1,
    },

    # -------------------------------------------------------------
    # 6. Finance (2 jobs)
    # -------------------------------------------------------------
    {
        "title": "Senior Financial Analyst - Strategic Planning",
        "category": "Finance",
        "description": (
            "We are hiring a Senior Financial Analyst to lead our corporate financial modeling, annual budget planning, "
            "and unit economics forecasting. You will report directly to the VP of Finance.\n\n"
            "You will build sophisticated three-statement financial models, forecast SaaS ARR expansion, analyze departmental "
            "variance, and deliver strategic financial analyses that support future venture capital and debt financing.\n\n"
            "The ideal candidate possesses deep spreadsheet wizardry, strong accounting fundamentals, and the ability to "
            "communicate financial implications clearly to non-financial department heads."
        ),
        "responsibilities": (
            "• Develop, maintain, and stress-test comprehensive multi-year SaaS financial forecasting models.\n"
            "• Analyze monthly and quarterly financial variance against budget targets, highlighting key cost drivers.\n"
            "• Partner with sales and growth leaders to track customer acquisition costs (CAC), payback periods, and net revenue retention (NRR).\n"
            "• Prepare board of directors reporting packets and investor quarterly update memorandums.\n"
            "• Optimize working capital, treasury management, and vendor procurement workflows."
        ),
        "required_skills": ["Financial Modeling", "Excel", "Data Analysis", "Forecasting", "Accounting"],
        "preferred_skills": ["SQL", "Power BI", "Tableau", "QuickBooks", "NetSuite"],
        "experience_level": ExperienceLevel.senior,
        "min_experience_years": 4,
        "max_experience_years": 8,
        "location": "New York, NY",
        "work_mode": WorkMode.hybrid,
        "employment_type": EmploymentType.full_time,
        "salary_min": 120000,
        "salary_max": 155000,
        "salary_currency": "USD",
        "vacancies": 1,
    },
    {
        "title": "Corporate Accountant & Billing Specialist",
        "category": "Finance",
        "description": (
            "TechVision Inc is seeking a detail-oriented Corporate Accountant to manage daily general ledger accounting, "
            "enterprise billing operations, and accounts receivable collections.\n\n"
            "You will handle monthly bank reconciliations, enforce revenue recognition rules under ASC 606, manage automated "
            "Stripe invoicing, and assist external auditors during annual audits.\n\n"
            "We offer a supportive team culture, transparent leadership, and career growth toward Assistant Controller roles."
        ),
        "responsibilities": (
            "• Oversee full-cycle accounts receivable, customer invoicing, and collection workflows via Stripe and QuickBooks.\n"
            "• Perform month-end close entries, balance sheet reconciliations, and amortization schedules.\n"
            "• Ensure compliance with ASC 606 multi-year SaaS subscription revenue recognition standards.\n"
            "• Prepare payroll journals and coordinate with external tax advisors on state sales tax filings.\n"
            "• Support annual financial audit preparations and compile auditor requested workpapers."
        ),
        "required_skills": ["Accounting", "Excel", "Financial Reporting", "Invoicing", "Tax"],
        "preferred_skills": ["QuickBooks", "Stripe", "NetSuite", "ERP Systems"],
        "experience_level": ExperienceLevel.mid,
        "min_experience_years": 2,
        "max_experience_years": 5,
        "location": "Dallas, TX",
        "work_mode": WorkMode.onsite,
        "employment_type": EmploymentType.full_time,
        "salary_min": 75000,
        "salary_max": 95000,
        "salary_currency": "USD",
        "vacancies": 1,
    },

    # -------------------------------------------------------------
    # 7. HR / Recruitment (2 jobs)
    # -------------------------------------------------------------
    {
        "title": "Senior Technical Recruiter",
        "category": "HR / Recruitment",
        "description": (
            "We are looking for a Senior Technical Recruiter who loves discovering exceptional software engineers, data scientists, "
            "and product leaders to scale our fast-growing teams.\n\n"
            "In this high-impact role, you will partner directly with our VP of Engineering and CTO to calibrate job requirements, "
            "build creative outbound sourcing strategies, conduct thorough behavioral screenings, and close top-tier offers.\n\n"
            "As an ambassador of SmartHire AI, you will champion a transparent, respectful, and frictionless candidate interview "
            "journey while dogfooding our own cutting-edge ATS tools."
        ),
        "responsibilities": (
            "• Drive full-cycle technical recruiting across senior engineering, machine learning, and product leadership roles.\n"
            "• Source diverse, passive talent pools using LinkedIn Recruiter, GitHub, and professional technical communities.\n"
            "• Lead candidate intake sessions, screen technical resumes, and conduct competency-based screening calls.\n"
            "• Facilitate debrief meetings with hiring managers and structure competitive equity/compensation packages.\n"
            "• Maintain high data integrity in our internal ATS and analyze recruiting funnel metrics to improve close rates."
        ),
        "required_skills": ["Technical Recruiting", "Sourcing", "Interviewing", "Applicant Tracking Systems", "Negotiation"],
        "preferred_skills": ["LinkedIn Recruiter", "Greenhouse", "Talent Acquisition", "HRIS"],
        "experience_level": ExperienceLevel.senior,
        "min_experience_years": 4,
        "max_experience_years": 9,
        "location": "San Francisco, CA (or Remote)",
        "work_mode": WorkMode.remote,
        "employment_type": EmploymentType.full_time,
        "salary_min": 105000,
        "salary_max": 145000,
        "salary_currency": "USD",
        "vacancies": 2,
    },
    {
        "title": "People Operations & HR Generalist",
        "category": "HR / Recruitment",
        "description": (
            "TechVision Inc is seeking an energetic People Operations Specialist to foster an inclusive, high-morale employee "
            "experience from onboarding through career development.\n\n"
            "You will manage benefits administration, design memorable new-hire orientation bootcamps, maintain employee "
            "handbooks, and advise team managers on performance development best practices.\n\n"
            "You will serve as a trusted partner to employees, ensuring our remote-first team remains connected, supported, "
            "and equipped with the resources they need to thrive."
        ),
        "responsibilities": (
            "• Coordinate end-to-end new employee onboarding, laptop provisioning, and benefits enrollment.\n"
            "• Manage health, dental, 401(k), and wellness program administration with external brokers.\n"
            "• Maintain and update HR policies, compliance requirements, and remote work safety standards.\n"
            "• Organize virtual and in-person company offsites, team celebrations, and employee engagement surveys.\n"
            "• Partner with leadership to resolve employee relations inquiries with confidentiality and empathy."
        ),
        "required_skills": ["Human Resources", "Onboarding", "Benefits Administration", "Employee Relations", "Communication"],
        "preferred_skills": ["Gusto", "BambooHR", "Slack", "Compliance"],
        "experience_level": ExperienceLevel.mid,
        "min_experience_years": 2,
        "max_experience_years": 5,
        "location": "Austin, TX",
        "work_mode": WorkMode.hybrid,
        "employment_type": EmploymentType.full_time,
        "salary_min": 75000,
        "salary_max": 100000,
        "salary_currency": "USD",
        "vacancies": 1,
    },

    # -------------------------------------------------------------
    # 8. Cybersecurity (2 jobs)
    # -------------------------------------------------------------
    {
        "title": "Information Security & DevSecOps Engineer",
        "category": "Cybersecurity",
        "description": (
            "We are seeking a proactive Information Security Engineer to protect our customer data, cloud assets, and software "
            "supply chain against evolving cyber threats.\n\n"
            "You will integrate security scanning into our CI/CD pipelines, conduct threat modeling for new architectural components, "
            "manage vulnerability bug bounties, and maintain our SOC 2 Type II and ISO 27001 compliance standards.\n\n"
            "You will advocate for security-by-design, empowering developers with automated guardrails rather than bureaucratic roadblocks."
        ),
        "responsibilities": (
            "• Implement and maintain SAST, DAST, and container vulnerability scanning in GitHub Actions pipelines.\n"
            "• Conduct regular threat modeling, architectural risk assessments, and internal penetration testing drills.\n"
            "• Lead SOC 2 Type II and GDPR audit preparedness, evidence collection, and policy enforcement.\n"
            "• Oversee Security Operations Center (SOC) telemetry, AWS GuardDuty alerts, and incident response playbooks.\n"
            "• Deliver modern, interactive security awareness and phishing resilience training to all employees."
        ),
        "required_skills": ["Cybersecurity", "DevSecOps", "AWS", "Linux", "Docker", "Penetration Testing"],
        "preferred_skills": ["Python", "Kubernetes", "SOC 2", "Terraform", "OAuth 2.0"],
        "experience_level": ExperienceLevel.senior,
        "min_experience_years": 4,
        "max_experience_years": 9,
        "location": "Washington, DC (or Remote)",
        "work_mode": WorkMode.remote,
        "employment_type": EmploymentType.full_time,
        "salary_min": 140000,
        "salary_max": 185000,
        "salary_currency": "USD",
        "vacancies": 1,
    },
    {
        "title": "Cybersecurity Incident Response Analyst",
        "category": "Cybersecurity",
        "description": (
            "TechVision Inc is looking for an Incident Response Analyst to safeguard our enterprise infrastructure around the clock.\n\n"
            "You will monitor SIEM dashboards, investigate anomalous endpoint behaviors, isolate security events, and lead "
            "digital forensics following suspicious activity.\n\n"
            "This position requires analytical problem-solving skills, calm composure under pressure, and a deep understanding "
            "of network protocols, attacker TTPs, and memory forensics."
        ),
        "responsibilities": (
            "• Monitor security event logs across AWS CloudTrail, CrowdStrike EDR, and Okta identity providers.\n"
            "• Triage, investigate, and contain security alerts and anomalous authentication attempts.\n"
            "• Perform disk and memory forensics to determine blast radius during simulated or real security incidents.\n"
            "• Maintain and automate incident response runbooks using Python and SOAR platforms.\n"
            "• Publish comprehensive post-incident Root Cause Analysis (RCA) reports with remediation timelines."
        ),
        "required_skills": ["Cybersecurity", "Incident Response", "SIEM", "Linux", "Network Security"],
        "preferred_skills": ["Python", "Forensics", "AWS", "Wireshark", "EDR"],
        "experience_level": ExperienceLevel.mid,
        "min_experience_years": 2,
        "max_experience_years": 5,
        "location": "Reston, VA",
        "work_mode": WorkMode.onsite,
        "employment_type": EmploymentType.full_time,
        "salary_min": 95000,
        "salary_max": 130000,
        "salary_currency": "USD",
        "vacancies": 2,
    },

    # -------------------------------------------------------------
    # 9. Cloud / Infrastructure (2 jobs)
    # -------------------------------------------------------------
    {
        "title": "Cloud Architect (AWS / GCP)",
        "category": "Cloud/Infrastructure",
        "description": (
            "We are seeking an enterprise Cloud Architect to design resilient, highly available multi-cloud architectures "
            "across Amazon Web Services (AWS) and Google Cloud Platform (GCP).\n\n"
            "You will work with engineering leads to evaluate distributed storage paradigms, multi-region database replication, "
            "serverless microservices, and disaster recovery architectures capable of enduring complete availability zone failures.\n\n"
            "This is a high-visibility leadership role guiding cloud expenditure efficiency, security baselines, and technical "
            "strategy across all product lines."
        ),
        "responsibilities": (
            "• Formulate cloud architectural blueprints and governance standards across AWS and GCP environments.\n"
            "• Design active-active multi-region failover strategies and automated disaster recovery protocols.\n"
            "• Lead cloud FinOps initiatives to optimize compute reservations, spot instances, and storage lifecycle tiers.\n"
            "• Evaluate emerging cloud technologies and conduct proof-of-concept validations for new infrastructure services.\n"
            "• Mentor senior DevOps engineers and participate in architectural review board evaluations."
        ),
        "required_skills": ["AWS", "Google Cloud", "Terraform", "Kubernetes", "System Design", "Docker"],
        "preferred_skills": ["Python", "Linux", "Microservices", "FinOps", "Networking"],
        "experience_level": ExperienceLevel.lead,
        "min_experience_years": 7,
        "max_experience_years": 15,
        "location": "Seattle, WA (or Remote)",
        "work_mode": WorkMode.remote,
        "employment_type": EmploymentType.full_time,
        "salary_min": 170000,
        "salary_max": 225000,
        "salary_currency": "USD",
        "vacancies": 1,
    },
    {
        "title": "Site Reliability Engineer (SRE)",
        "category": "Cloud/Infrastructure",
        "description": (
            "TechVision Inc is seeking an SRE to apply software engineering principles to operations, infrastructure, "
            "and service availability.\n\n"
            "You will establish Service Level Objectives (SLOs) and Error Budgets, eradicate manual toil through automation, "
            "and build self-healing distributed systems that maintain five-nines availability.\n\n"
            "You will lead blameless postmortems, build automated chaos engineering experiments, and ensure our systems gracefully "
            "handle massive surges in recruitment traffic."
        ),
        "responsibilities": (
            "• Define, monitor, and enforce Service Level Indicators (SLIs) and Service Level Objectives (SLOs).\n"
            "• Build automation tools in Go or Python to eliminate manual operational interventions and cloud toil.\n"
            "• Conduct chaos engineering experiments to surface latency spikes and network partition vulnerabilities.\n"
            "• Manage on-call escalation schedules and facilitate blameless postmortem incident reviews.\n"
            "• Optimize distributed tracing and metrics ingestion pipelines to identify slow database queries."
        ),
        "required_skills": ["Linux", "Kubernetes", "Docker", "Python", "Prometheus", "Grafana", "CI/CD"],
        "preferred_skills": ["Go", "AWS", "Terraform", "PostgreSQL", "Kafka"],
        "experience_level": ExperienceLevel.senior,
        "min_experience_years": 4,
        "max_experience_years": 8,
        "location": "San Francisco, CA",
        "work_mode": WorkMode.hybrid,
        "employment_type": EmploymentType.full_time,
        "salary_min": 140000,
        "salary_max": 180000,
        "salary_currency": "USD",
        "vacancies": 2,
    },
]


def seed_database():
    """Seed sample recruiter, candidate, company, and 26 diverse job postings."""
    # Ensure all model tables exist before seeding (critical on fresh Render PostgreSQL)
    import app.models  # noqa: F401
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # 1. Create or retrieve sample company
        stmt = select(Company).where(Company.name == "TechVision Inc")
        company = db.execute(stmt).scalar_one_or_none()
        if not company:
            company = Company(
                name="TechVision Inc",
                description="Next-generation intelligent enterprise software and talent recommendation platform.",
                industry="Information Technology & Software",
                website="https://techvision-ai.example.com",
                logo_url="https://images.unsplash.com/photo-1549923746-c502d488b3ea?w=150&auto=format&fit=crop",
                size="250-500 employees",
                founded_year=2019,
                location="San Francisco, CA",
            )
            db.add(company)
            db.flush()
            print("[OK] Created sample company: TechVision Inc")

        # 2. Create or retrieve sample recruiter
        recruiter_email = "recruiter@demo.com"
        stmt = select(User).where(User.email == recruiter_email)
        recruiter = db.execute(stmt).scalar_one_or_none()
        if not recruiter:
            recruiter = User(
                email=recruiter_email,
                hashed_password=hash_password("Demo@1234"),
                role=UserRole.recruiter,
                is_active=True,
                is_verified=True,
            )
            db.add(recruiter)
            db.flush()

            recruiter_profile = RecruiterProfile(
                user_id=recruiter.id,
                full_name="Sarah Jenkins",
                phone="+1 (415) 555-0192",
                company_id=company.id,
                job_title="Lead Talent Acquisition Partner",
                bio="Passionate about connecting exceptional engineering and product talent with transformative teams.",
            )
            db.add(recruiter_profile)
            print(f"[OK] Created sample recruiter: {recruiter_email} / Demo@1234")

        # 3. Create or retrieve sample job seeker
        seeker_email = "seeker@demo.com"
        stmt = select(User).where(User.email == seeker_email)
        seeker = db.execute(stmt).scalar_one_or_none()
        if not seeker:
            seeker = User(
                email=seeker_email,
                hashed_password=hash_password("Demo@1234"),
                role=UserRole.job_seeker,
                is_active=True,
                is_verified=True,
            )
            db.add(seeker)
            db.flush()

            seeker_profile = JobSeekerProfile(
                user_id=seeker.id,
                full_name="Alex Rivera",
                headline="Senior Full Stack & Python Engineer | FastAPI, React, Cloud",
                bio="Software engineer with 4+ years of experience architecting resilient web services, data pipelines, and responsive frontend applications.",
                phone="+1 (512) 555-0144",
                location="San Francisco, CA",
                desired_job_title="Senior Python Backend Developer",
                experience_level=ProfileExperienceLevel.mid,
                skills=["Python", "FastAPI", "React", "TypeScript", "PostgreSQL", "Docker", "AWS", "Git", "REST API", "Tailwind CSS"],
                education=[
                    {
                        "institution": "University of California, Berkeley",
                        "degree": "Bachelor of Science",
                        "field": "Computer Science",
                        "start_year": 2017,
                        "end_year": 2021,
                        "gpa": "3.8",
                    }
                ],
                work_experience=[
                    {
                        "company": "CloudScale Systems",
                        "title": "Software Engineer",
                        "start_date": "2021-06",
                        "end_date": "2024-08",
                        "current": False,
                        "description": "Architected high-throughput microservices using Python FastAPI and PostgreSQL. Scaled async message queues with Redis and Celery.",
                        "skills_used": ["Python", "FastAPI", "PostgreSQL", "Docker", "Redis"],
                    }
                ],
                projects=[
                    {
                        "name": "SmartHire ATS Scorer",
                        "description": "Full stack ATS scoring tool with automatic keyword density checking and skill matching.",
                        "technologies": ["Python", "FastAPI", "React", "PostgreSQL"],
                        "url": "https://github.com/example/ats-scorer",
                        "github_url": "https://github.com/example/ats-scorer",
                    }
                ],
                certifications=[
                    {
                        "name": "AWS Certified Solutions Architect - Associate",
                        "issuer": "Amazon Web Services",
                        "year": 2023,
                        "url": "https://aws.amazon.com/verification",
                    }
                ],
                preferred_locations=["San Francisco, CA", "Remote", "New York, NY"],
                remote_preference=RemotePreference.flexible,
                expected_salary_min=135000,
                expected_salary_max=165000,
                profile_completion_pct=90,
            )
            db.add(seeker_profile)
            print(f"[OK] Created sample job seeker: {seeker_email} / Demo@1234")

        # 4. Insert sample jobs
        future_deadline = date.today() + timedelta(days=60)
        inserted_jobs = 0

        for item in SAMPLE_JOBS:
            # Check if job title already exists
            existing_job = db.execute(
                select(Job).where(Job.title == item["title"], Job.is_sample == True)
            ).scalar_one_or_none()

            if existing_job:
                continue

            job = Job(
                recruiter_id=recruiter.id,
                company_id=company.id,
                title=item["title"],
                company_name_override=company.name,
                description=item["description"],
                responsibilities=item["responsibilities"],
                required_skills=item["required_skills"],
                preferred_skills=item["preferred_skills"],
                min_qualifications="Bachelor's degree in Computer Science, Engineering, or equivalent practical experience.",
                experience_level=item["experience_level"],
                min_experience_years=item["min_experience_years"],
                max_experience_years=item["max_experience_years"],
                location=item["location"],
                work_mode=item["work_mode"],
                employment_type=item["employment_type"],
                salary_min=item["salary_min"],
                salary_max=item["salary_max"],
                salary_currency=item["salary_currency"],
                application_deadline=future_deadline,
                vacancies=item.get("vacancies", 1),
                status=JobStatus.published,
                is_sample=True,
                posted_at=datetime.utcnow() - timedelta(days=inserted_jobs % 10),
            )
            db.add(job)
            db.flush()

            for s in item["required_skills"]:
                db.add(JobSkill(job_id=job.id, skill_name=s, is_required=True))

            for s in item["preferred_skills"]:
                db.add(JobSkill(job_id=job.id, skill_name=s, is_required=False))

            inserted_jobs += 1

        db.commit()
        print(f"[OK] Seed complete: {inserted_jobs} sample jobs successfully populated.")

    except Exception as e:
        db.rollback()
        print(f"Error seeding database: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    print("Starting SmartHire AI seed data population...")
    seed_database()
