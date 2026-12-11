import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/Button'
import { Sparkles, ArrowRight, Github, Twitter, Linkedin } from 'lucide-react'

interface LandingLayoutProps {
  children: React.ReactNode
}

export const LandingLayout: React.FC<LandingLayoutProps> = ({ children }) => {
  const { user, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const dashboardPath = user?.role === 'recruiter' ? '/recruiter/dashboard' : '/seeker/dashboard'

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans">
      {/* Navbar */}
      <header className="sticky top-0 z-40 w-full backdrop-blur-md bg-white/80 border-b border-slate-200/80 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-[#1E3A5F] to-blue-600 flex items-center justify-center text-white shadow-sm transition-transform group-hover:scale-105">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-[#1E3A5F]">SmartHire</span>
              <span className="text-xl font-bold tracking-tight text-blue-600"> AI</span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center space-x-8 text-sm font-medium text-slate-600">
            <a href="#how-it-works" className="hover:text-blue-600 transition-colors">
              How It Works
            </a>
            <a href="#features" className="hover:text-blue-600 transition-colors">
              Features
            </a>
            <a href="#ats-engine" className="hover:text-blue-600 transition-colors">
              ATS Engine
            </a>
            <a href="#about" className="hover:text-blue-600 transition-colors">
              About
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Button onClick={() => navigate(dashboardPath)} rightIcon={<ArrowRight className="h-4 w-4" />}>
                Go to Dashboard
              </Button>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Sign In
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Get Started</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="space-y-4 md:col-span-1">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-[#1E3A5F] flex items-center justify-center text-white">
                  <Sparkles className="h-4 w-4" />
                </div>
                <span className="text-lg font-bold text-[#1E3A5F]">SmartHire AI</span>
              </div>
              <p className="text-sm text-slate-500 leading-relaxed">
                Next-generation intelligent job matching and ATS resume optimization powered by deep AI analytics.
              </p>
              <div className="flex space-x-4 text-slate-400">
                <a href="https://twitter.com" target="_blank" rel="noreferrer" className="hover:text-blue-600 transition-colors">
                  <Twitter className="h-5 w-5" />
                </a>
                <a href="https://linkedin.com" target="_blank" rel="noreferrer" className="hover:text-blue-600 transition-colors">
                  <Linkedin className="h-5 w-5" />
                </a>
                <a href="https://github.com" target="_blank" rel="noreferrer" className="hover:text-slate-800 transition-colors">
                  <Github className="h-5 w-5" />
                </a>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900 mb-4">
                For Job Seekers
              </h4>
              <ul className="space-y-2.5 text-sm text-slate-600">
                <li><Link to="/seeker/find-jobs" className="hover:text-blue-600">Browse Jobs</Link></li>
                <li><Link to="/seeker/resume-analyzer" className="hover:text-blue-600">ATS Resume Checker</Link></li>
                <li><Link to="/register" className="hover:text-blue-600">Smart Job Matching</Link></li>
                <li><Link to="/seeker/help" className="hover:text-blue-600">Career Advice & FAQ</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900 mb-4">
                For Recruiters
              </h4>
              <ul className="space-y-2.5 text-sm text-slate-600">
                <li><Link to="/register" className="hover:text-blue-600">Post Vacancies</Link></li>
                <li><Link to="/recruiter/candidates" className="hover:text-blue-600">Candidate Search</Link></li>
                <li><Link to="/recruiter/dashboard" className="hover:text-blue-600">Hiring Pipeline Analytics</Link></li>
                <li><Link to="/recruiter/company-profile" className="hover:text-blue-600">Employer Branding</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900 mb-4">
                Platform
              </h4>
              <ul className="space-y-2.5 text-sm text-slate-600">
                <li><a href="#about" className="hover:text-blue-600">About SmartHire AI</a></li>
                <li><span className="text-slate-400">Security & SAIF Compliance</span></li>
                <li><span className="text-slate-400">Privacy Policy</span></li>
                <li><span className="text-slate-400">Terms of Service</span></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-slate-100 mt-12 pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400">
            <p>© {new Date().getFullYear()} SmartHire AI Platform. All rights reserved.</p>
            <p className="mt-2 sm:mt-0">Engineered with Precision & Integrity.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default LandingLayout
