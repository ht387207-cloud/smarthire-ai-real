import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './contexts/AuthContext'

// Public pages
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/auth/LoginPage'
import RegisterPage from './pages/auth/RegisterPage'
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage'
import ResetPasswordPage from './pages/auth/ResetPasswordPage'

// Auth guards
import ProtectedRoute from './components/auth/ProtectedRoute'
import RoleGuard from './components/auth/RoleGuard'

// Job Seeker pages
import SeekerDashboard from './pages/seeker/Dashboard'
import FindJobs from './pages/seeker/FindJobs'
import ResumeAnalyzer from './pages/seeker/ResumeAnalyzer'
import MyApplications from './pages/seeker/MyApplications'
import SavedJobs from './pages/seeker/SavedJobs'
import SeekerProfile from './pages/seeker/Profile'
import Information from './pages/seeker/Information'
import SeekerNotifications from './pages/seeker/Notifications'
import SeekerSettings from './pages/seeker/Settings'
import HelpSupport from './pages/seeker/HelpSupport'

// Recruiter pages
import RecruiterDashboard from './pages/recruiter/Dashboard'
import PostJob from './pages/recruiter/PostJob'
import ManageJobs from './pages/recruiter/ManageJobs'
import Applicants from './pages/recruiter/Applicants'
import CandidateDetail from './pages/recruiter/CandidateDetail'
import SearchCandidates from './pages/recruiter/SearchCandidates'
import CompanyProfile from './pages/recruiter/CompanyProfile'
import RecruiterNotifications from './pages/recruiter/Notifications'
import RecruiterSettings from './pages/recruiter/Settings'

import { Spinner } from './components/ui/Spinner'

/** Redirect authenticated users to their role's dashboard */
function HomeRedirect() {
  const { isAuthenticated, user, isLoading } = useAuth()
  if (isLoading) return <div className="flex items-center justify-center h-screen"><Spinner size="lg" /></div>
  if (!isAuthenticated) return <LandingPage />
  if (user?.role === 'recruiter') return <Navigate to="/recruiter/dashboard" replace />
  return <Navigate to="/seeker/dashboard" replace />
}

/** Seeker guard shorthand */
function SeekerRoute({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute>
      <RoleGuard allowedRoles={['job_seeker']}>{children}</RoleGuard>
    </ProtectedRoute>
  )
}

/** Recruiter guard shorthand */
function RecruiterRoute({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute>
      <RoleGuard allowedRoles={['recruiter']}>{children}</RoleGuard>
    </ProtectedRoute>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* ── Public ──────────────────────────────────────────── */}
        <Route path="/" element={<HomeRedirect />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        {/* ── Job Seeker ─────────────────────────────────────── */}
        <Route path="/seeker" element={<Navigate to="/seeker/dashboard" replace />} />
        <Route path="/seeker/dashboard"       element={<SeekerRoute><SeekerDashboard /></SeekerRoute>} />
        <Route path="/seeker/find-jobs"       element={<SeekerRoute><FindJobs /></SeekerRoute>} />
        <Route path="/seeker/resume-analyzer" element={<SeekerRoute><ResumeAnalyzer /></SeekerRoute>} />
        <Route path="/seeker/applications"    element={<SeekerRoute><MyApplications /></SeekerRoute>} />
        <Route path="/seeker/saved-jobs"      element={<SeekerRoute><SavedJobs /></SeekerRoute>} />
        <Route path="/seeker/profile"         element={<SeekerRoute><SeekerProfile /></SeekerRoute>} />
        <Route path="/seeker/information"     element={<SeekerRoute><Information /></SeekerRoute>} />
        <Route path="/seeker/notifications"   element={<SeekerRoute><SeekerNotifications /></SeekerRoute>} />
        <Route path="/seeker/settings"        element={<SeekerRoute><SeekerSettings /></SeekerRoute>} />
        <Route path="/seeker/help"            element={<SeekerRoute><HelpSupport /></SeekerRoute>} />

        {/* ── Recruiter ──────────────────────────────────────── */}
        <Route path="/recruiter" element={<Navigate to="/recruiter/dashboard" replace />} />
        <Route path="/recruiter/dashboard"          element={<RecruiterRoute><RecruiterDashboard /></RecruiterRoute>} />
        <Route path="/recruiter/post-job"           element={<RecruiterRoute><PostJob /></RecruiterRoute>} />
        <Route path="/recruiter/post-job/:jobId"    element={<RecruiterRoute><PostJob /></RecruiterRoute>} />
        <Route path="/recruiter/manage-jobs"        element={<RecruiterRoute><ManageJobs /></RecruiterRoute>} />
        <Route path="/recruiter/applicants"         element={<RecruiterRoute><Applicants /></RecruiterRoute>} />
        <Route path="/recruiter/applicants/:applicationId" element={<RecruiterRoute><CandidateDetail /></RecruiterRoute>} />
        <Route path="/recruiter/search-candidates"  element={<RecruiterRoute><SearchCandidates /></RecruiterRoute>} />
        <Route path="/recruiter/candidates"          element={<RecruiterRoute><SearchCandidates /></RecruiterRoute>} />
        <Route path="/recruiter/company-profile"    element={<RecruiterRoute><CompanyProfile /></RecruiterRoute>} />
        <Route path="/recruiter/notifications"      element={<RecruiterRoute><RecruiterNotifications /></RecruiterRoute>} />
        <Route path="/recruiter/settings"           element={<RecruiterRoute><RecruiterSettings /></RecruiterRoute>} />

        {/* ── Catch-all ─────────────────────────────────────── */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
