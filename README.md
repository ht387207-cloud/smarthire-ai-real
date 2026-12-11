# SmartHire AI 🧠

> **Your Skills. Your Score. Your Next Opportunity.**

An AI-powered smart job recommendation and recruitment platform with resume validation, ATS scoring, and intelligent job matching.

---

## 📋 Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Quick Start with Docker](#quick-start-with-docker)
- [Manual Setup](#manual-setup)
- [Demo Accounts](#demo-accounts)
- [Configuration](#configuration)
- [Architecture](#architecture)
- [API Documentation](#api-documentation)

---

## ✨ Features

### Job Seekers
- 📄 **Resume Validation** — 4-step pipeline (file → extract → classify → score)
- 🎯 **ATS Scoring** — 100-point weighted compatibility score
- 💡 **Smart Recommendations** — Rule-based matching engine (LLM-optional)
- 📊 **Dashboard Analytics** — Charts for applications, scores, status
- 📱 **Application Tracking** — Full status history and timeline

### Recruiters
- 📝 **Job Posting** — Full CRUD with draft/publish workflow
- 👥 **Candidate Ranking** — AI-powered compatibility scores
- 🔍 **Candidate Search** — Filter by skills, experience, score
- 📈 **Recruitment Analytics** — Applicants per job, status distribution
- 📒 **Recruiter Notes** — Internal notes per application

### Platform
- 🔐 JWT authentication with role-based access control
- 🛡️ Secure resume storage (not publicly accessible)
- 🔔 In-app notifications
- 📱 Fully responsive (mobile, tablet, desktop)
- 🌙 Professional navy/blue design system

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS |
| UI Components | Custom + Radix UI primitives |
| Charts | Recharts |
| Backend | Python 3.11, FastAPI |
| Database | PostgreSQL 15 + SQLAlchemy 2 + Alembic |
| Auth | JWT (python-jose) + bcrypt |
| Resume Processing | pdfplumber + python-docx |
| AI/Matching | Rule-based engine (OpenAI optional) |
| Deployment | Docker Compose |

---

## 🚀 Quick Start with Docker

**Prerequisites:** Docker Desktop installed and running.

```bash
# 1. Clone and navigate
cd smarthire-ai

# 2. Copy environment file
cp .env.example .env
# Edit .env if needed (defaults work for Docker)

# 3. Launch everything
docker-compose up --build

# App will be available at:
#   Frontend: http://localhost:5173
#   Backend:  http://localhost:8000
#   API Docs: http://localhost:8000/docs
```

---

## 🔧 Manual Setup

### Prerequisites
- Node.js 20+
- Python 3.11+
- PostgreSQL 15+

### 1. Database Setup

```bash
# Create database
psql -U postgres
CREATE DATABASE smarthire_db;
CREATE USER smarthire WITH PASSWORD 'smarthire_secret';
GRANT ALL PRIVILEGES ON DATABASE smarthire_db TO smarthire;
\q
```

### 2. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
venv\Scripts\activate  # Windows
# source venv/bin/activate  # Linux/Mac

# Install dependencies
pip install -r requirements.txt

# Copy and configure environment
copy .env.example .env  # Windows
# cp .env.example .env  # Linux/Mac
# Edit .env with your DATABASE_URL and SECRET_KEY

# Run database migrations
alembic upgrade head

# Seed sample data (25+ jobs + demo accounts)
python seed_data.py

# Start backend server
uvicorn app.main:app --reload --port 8000
```

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Copy environment file
copy .env.example .env  # Windows

# Start development server
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## 👤 Demo Accounts

| Role | Email | Password |
|------|-------|----------|
| Job Seeker | seeker@demo.com | Demo@1234 |
| Recruiter | recruiter@demo.com | Demo@1234 |

---

## ⚙️ Configuration

### Required Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | PostgreSQL connection string | ✅ Yes |
| `SECRET_KEY` | JWT signing key (min 32 chars) | ✅ Yes |

### Optional Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `ACCESS_TOKEN_EXPIRE_MINUTES` | JWT expiry | 30 |
| `MAX_FILE_SIZE_MB` | Resume upload size limit | 10 |
| `OPENAI_API_KEY` | Enable LLM-enhanced analysis | (empty = rule-based) |
| `OCR_ENABLED` | Enable Tesseract OCR for scanned PDFs | false |
| `SMTP_HOST` | Email server for password reset | (empty = console log) |

---

## 🏗️ Architecture

```
smarthire-ai/
├── frontend/                    # React + Vite + TypeScript
│   ├── src/
│   │   ├── api/                # Typed API client modules
│   │   ├── components/         # Reusable UI components
│   │   │   ├── ui/             # Base components (Button, Card, etc.)
│   │   │   ├── layout/         # Page layouts (Seeker, Recruiter, Landing)
│   │   │   ├── charts/         # Recharts wrappers
│   │   │   ├── resume/         # Resume upload + score display
│   │   │   ├── jobs/           # Job cards and filters
│   │   │   └── candidates/     # Candidate cards
│   │   ├── contexts/           # React contexts (AuthContext)
│   │   ├── hooks/              # Custom hooks
│   │   ├── pages/
│   │   │   ├── seeker/         # All job seeker pages (11 pages)
│   │   │   └── recruiter/      # All recruiter pages (8 pages)
│   │   └── types/              # TypeScript interfaces
│
├── backend/                     # FastAPI + Python
│   ├── app/
│   │   ├── models/             # SQLAlchemy models
│   │   ├── schemas/            # Pydantic request/response schemas
│   │   ├── routers/            # FastAPI route handlers
│   │   └── services/           # Business logic
│   │       ├── auth_service.py        # JWT + password hashing
│   │       ├── file_service.py        # Secure file operations
│   │       ├── resume_validator.py    # 4-step validation pipeline
│   │       ├── resume_parser.py       # Text extraction + skill detection
│   │       ├── ats_scorer.py          # 100-point ATS scoring engine
│   │       └── job_matcher.py         # Recommendation engine
│   ├── alembic/                # Database migrations
│   ├── uploads/                # Private file storage (not web-accessible)
│   └── seed_data.py            # Sample jobs + demo accounts
│
└── docker-compose.yml          # One-command deployment
```

---

## 📖 ATS Scoring Weights

| Component | Weight | Description |
|-----------|--------|-------------|
| Required Skills Match | 35 pts | How many required skills appear in resume |
| Keyword Coverage | 20 pts | JD keyword density in resume |
| Experience Match | 15 pts | Years of experience vs. requirement |
| Education Match | 10 pts | Degree level vs. requirement |
| Projects & Certs | 10 pts | Relevant projects and certifications |
| Resume Structure | 10 pts | Formatting, sections, readability |
| **Total** | **100 pts** | |

> ⚠️ **Disclaimer**: ATS scores are estimated compatibility indicators only. They do not represent or predict scores from any specific employer's ATS system.

---

## 📚 API Documentation

Interactive API docs available at: **http://localhost:8000/docs**

Key endpoints:
- `POST /auth/register` — Create account
- `POST /auth/login` — Get JWT tokens
- `POST /resumes/upload` — Upload and validate resume
- `POST /analyzer/analyze` — Get ATS score
- `GET /jobs/` — Browse jobs with filters
- `GET /jobs/recommended` — Get personalized recommendations
- `POST /applications/` — Apply to a job

---

## 🔒 Security Notes

- Passwords are hashed with bcrypt (12 rounds)
- JWT tokens expire and can be refreshed
- Resume files are stored in a private directory
- Role-based access control on all protected endpoints
- File type validation uses magic bytes, not filename alone
- SQL injection protection via SQLAlchemy ORM
- CORS restricted to configured FRONTEND_URL

---

## 📝 License

MIT License — see LICENSE file.

---

*Built with ❤️ using SmartHire AI*
