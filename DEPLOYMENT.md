# SmartHire AI — Deployment Guide (Vercel + Render + PostgreSQL + Gemini)

> **Stack:** React + Vite (`frontend/` on **Vercel**) · FastAPI + Gunicorn (`backend/` on **Render**) · Managed PostgreSQL (Render) · Google Gemini AI (`google-genai`)

---

## 1  Local Development

```powershell
# Terminal 1 — Backend (FastAPI)
cd C:\Users\sunit\.gemini\antigravity\scratch\smarthire-ai\backend
.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000

# Terminal 2 — Frontend (Vite)
cd C:\Users\sunit\.gemini\antigravity\scratch\smarthire-ai\frontend
npm run dev -- --port 5173
```

- Local Frontend: http://localhost:5173
- Local Backend API docs: http://127.0.0.1:8000/docs
- Demo accounts (seeded automatically):
  - Job Seeker: `seeker@demo.com` / `Demo@1234`
  - Recruiter: `recruiter@demo.com` / `Demo@1234`

> **Do NOT create `frontend/.env` for local development.** Vite proxies `/api/*` → `http://localhost:8000` automatically.

---

## 2  Push to a Private GitHub Repository

1. Install/sign in to GitHub (either in VS Code Source Control or via GitHub CLI `gh auth login`).
2. Create a **Private** repository named **`SmartHire-AI`** on https://github.com/new.
3. Push from the project root (`C:\Users\sunit\Desktop\SmartHire-AI` or `C:\Users\sunit\.gemini\antigravity\scratch\smarthire-ai`):
   ```powershell
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/SmartHire-AI.git
   git push -u origin main
   ```
   > `.gitignore` automatically excludes `.env`, `*.env`, `*.db`, `backend/uploads/`, `node_modules/`, `.venv/`, and `frontend/dist/`.

---

## 3  Deploy Backend + PostgreSQL on Render (`render.yaml`)

1. Sign in at https://dashboard.render.com with GitHub.
2. Click **New +** → **Blueprint** → select your **`SmartHire-AI`** repository.
3. Render reads [`render.yaml`](./render.yaml) automatically and sets up:
   - **PostgreSQL database (`smarthire-postgres`)**
   - **Web service (`smarthire-ai-backend`)** with `rootDir: backend`, `pip install -r requirements.txt`, and start command:
     ```
     python seed_data.py && gunicorn app.main:app -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:$PORT --workers 1 --timeout 120
     ```
4. When prompted by Render, fill in the two secret/URL variables:
   - `GEMINI_API_KEY`: your Google AI Studio Gemini API key
   - `FRONTEND_URL`: temporary `https://smarthire-ai.vercel.app` (update right after Vercel deploy)
5. Deploy and copy your live Render backend URL (e.g. `https://smarthire-ai-backend.onrender.com`).

> **Persistent Resume Storage:** Uploaded PDF/DOCX bytes are stored in PostgreSQL (`resumes.file_content`) as well as local disk, so resumes remain downloadable after Render restarts.

---

## 4  Deploy Frontend on Vercel

1. Sign in at https://vercel.com/new with GitHub and import **`SmartHire-AI`**.
2. Set:
   - **Root Directory:** `frontend`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add Environment Variable:
   - **`VITE_API_BASE_URL`** = `https://your-render-backend.onrender.com` *(no trailing slash)*
4. Click **Deploy** and copy your Vercel URL (e.g. `https://smart-hire-ai.vercel.app`).
5. Go back to **Render → `smarthire-ai-backend` → Environment**, update `FRONTEND_URL` to your exact Vercel URL, and click **Save & Deploy**.

---

## 5  Verify Live Deployment

1. Open `https://your-render-backend.onrender.com/health` → expect `"status": "healthy"`, `"database": "connected"`, `"ai_provider": "google-gemini"`.
2. Open `https://your-vercel-app.vercel.app`:
   - Refresh `/seeker/dashboard` and `/seeker/resume-analyzer` directly (tests `vercel.json` SPA rewrites).
   - Sign in with `seeker@demo.com` / `Demo@1234`, upload a resume, run ATS analysis, and check Find Jobs.
