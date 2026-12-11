# SmartHire AI — Full Stack Setup Script
# Run this from: C:\Users\sunit\.gemini\antigravity\scratch\smarthire-ai\backend
# Prerequisites: Python 3.10+, PostgreSQL 15+ running locally

param(
    [string]$PgHost = "localhost",
    [string]$PgPort = "5432",
    [string]$PgSuperUser = "postgres",
    [string]$PgSuperPass = "postgres",
    [string]$DbUser = "smarthire",
    [string]$DbPass = "smarthire_secret",
    [string]$DbName = "smarthire_db"
)

$ErrorActionPreference = "Stop"
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$backendDir = Join-Path $scriptDir "backend"

Write-Host "`n╔══════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║    SmartHire AI — Setup          ║" -ForegroundColor Cyan
Write-Host "╚══════════════════════════════════╝`n" -ForegroundColor Cyan

# ── Step 1: Find psql ────────────────────────────────────────────
$psql = Get-Command psql -ErrorAction SilentlyContinue
if (-not $psql) {
    $candidates = Get-ChildItem "C:\Program Files\PostgreSQL\*\bin\psql.exe" -ErrorAction SilentlyContinue
    if ($candidates) {
        $psqlPath = $candidates[0].FullName
        $pgBin    = Split-Path $psqlPath -Parent
        $env:PATH = "$pgBin;$env:PATH"
        Write-Host "✅ Found psql at: $psqlPath" -ForegroundColor Green
    } else {
        Write-Host "❌ psql.exe not found. Install PostgreSQL first." -ForegroundColor Red
        Write-Host "   Download: https://www.postgresql.org/download/windows/" -ForegroundColor Yellow
        exit 1
    }
} else {
    Write-Host "✅ psql found: $($psql.Source)" -ForegroundColor Green
}

# ── Step 2: Create DB user and database ─────────────────────────
Write-Host "`n🗄  Creating database user and schema..." -ForegroundColor Yellow
$env:PGPASSWORD = $PgSuperPass
$createSQL = @"
DO `$`$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = '$DbUser') THEN
    CREATE ROLE $DbUser LOGIN PASSWORD '$DbPass';
  END IF;
END
`$`$;

SELECT 'CREATE DATABASE $DbName OWNER $DbUser'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = '$DbName')\gexec
GRANT ALL PRIVILEGES ON DATABASE $DbName TO $DbUser;
"@

$createSQL | psql -h $PgHost -p $PgPort -U $PgSuperUser -d postgres 2>&1
Write-Host "✅ Database user and schema ready." -ForegroundColor Green

# ── Step 3: Python venv ──────────────────────────────────────────
Write-Host "`n🐍  Setting up Python virtual environment..." -ForegroundColor Yellow
if (-not (Test-Path "$backendDir\.venv")) {
    python -m venv "$backendDir\.venv"
}

$pip = "$backendDir\.venv\Scripts\python.exe"
& $pip -m pip install -q --upgrade pip
& $pip -m pip install -q -r "$backendDir\requirements.txt"
Write-Host "✅ Python dependencies installed." -ForegroundColor Green

# ── Step 4: Alembic migrations ───────────────────────────────────
Write-Host "`n📦  Running database migrations..." -ForegroundColor Yellow
Push-Location $backendDir
& "$backendDir\.venv\Scripts\alembic.exe" upgrade head 2>&1
Pop-Location
Write-Host "✅ Migrations applied." -ForegroundColor Green

# ── Step 5: Seed data ────────────────────────────────────────────
Write-Host "`n🌱  Seeding sample data..." -ForegroundColor Yellow
Push-Location $backendDir
& $pip seed_data.py 2>&1
Pop-Location
Write-Host "✅ Sample data seeded." -ForegroundColor Green

Write-Host "`n╔══════════════════════════════════════════════╗" -ForegroundColor Green
Write-Host "║  ✅ Backend setup complete!                   ║" -ForegroundColor Green
Write-Host "╠══════════════════════════════════════════════╣" -ForegroundColor Green
Write-Host "║  Start backend:                               ║" -ForegroundColor Green
Write-Host "║    cd backend                                 ║" -ForegroundColor Green
Write-Host "║    .venv\Scripts\uvicorn app.main:app --reload ║" -ForegroundColor Green
Write-Host "║                                               ║" -ForegroundColor Green
Write-Host "║  Demo accounts:                               ║" -ForegroundColor Green
Write-Host "║    seeker@demo.com  / demo1234               ║" -ForegroundColor Green
Write-Host "║    recruiter@demo.com / demo1234             ║" -ForegroundColor Green
Write-Host "╚══════════════════════════════════════════════╝`n" -ForegroundColor Green
