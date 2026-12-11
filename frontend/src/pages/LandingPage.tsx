import React from 'react'
import { Link } from 'react-router-dom'
import { LandingLayout } from '@/components/layout/LandingLayout'
import { Button } from '@/components/ui/Button'
import {
  Sparkles,
  FileCheck,
  Target,
  BarChart3,
  Search,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Award,
  Zap,
  Users,
  Building,
  Upload,
} from 'lucide-react'

export const LandingPage: React.FC = () => {
  return (
    <LandingLayout>
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 md:pt-20 md:pb-28">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(45%_35%_at_50%_20%,rgba(59,130,246,0.12),transparent)]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200/80 text-blue-700 text-xs font-semibold animate-in fade-in">
              <Sparkles className="h-3.5 w-3.5 text-blue-600" />
              <span>Next-Generation AI Career & Recruiting Intelligence</span>
            </div>

            <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.15]">
              Your Skills. Your Score.{' '}
              <span className="bg-gradient-to-r from-[#1E3A5F] via-blue-600 to-sky-500 bg-clip-text text-transparent">
                Your Next Opportunity.
              </span>
            </h1>

            <p className="text-lg md:text-xl text-slate-600 font-normal leading-relaxed max-w-2xl mx-auto">
              SmartHire AI evaluates your resume against modern Applicant Tracking Systems, matches your unique strengths to verified jobs, and accelerates your hiring journey with precision.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
              <Link to="/register?role=job_seeker" className="w-full sm:w-auto">
                <Button size="lg" className="w-full sm:w-auto h-12 px-7 text-base shadow-md">
                  Get Started as Job Seeker
                </Button>
              </Link>
              <Link to="/register?role=recruiter" className="w-full sm:w-auto">
                <Button
                  size="lg"
                  variant="outline"
                  className="w-full sm:w-auto h-12 px-7 text-base border-slate-300 text-slate-800"
                >
                  Post a Job as Recruiter
                </Button>
              </Link>
            </div>

            {/* Key Assurance Badges */}
            <div className="flex flex-wrap items-center justify-center gap-6 pt-6 text-xs text-slate-500">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Instant ATS Scoring
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Verified Job Listings
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Secure & Compliant
              </span>
            </div>
          </div>

          {/* Interactive Feature Mockup Hero Graphic */}
          <div className="mt-14 max-w-5xl mx-auto rounded-2xl border border-slate-200/90 bg-white/95 p-4 sm:p-6 shadow-xl backdrop-blur-sm">
            <div className="rounded-xl bg-slate-900 text-white p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-8">
              <div className="space-y-4 max-w-md">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 text-sky-400 text-xs font-semibold">
                  <Zap className="h-3.5 w-3.5" /> Live Analyzer Preview
                </div>
                <h3 className="text-2xl font-bold tracking-tight text-white">
                  Real-time ATS parsing and semantic capability matching.
                </h3>
                <p className="text-slate-400 text-sm leading-relaxed">
                  Extract sections, detect missing keywords, score project impact, and verify layout compliance before you send your application.
                </p>
                <div className="flex gap-4 pt-2">
                  <div>
                    <span className="block text-2xl font-bold text-emerald-400">92/100</span>
                    <span className="text-xs text-slate-400">ATS Readiness</span>
                  </div>
                  <div className="border-l border-slate-700 pl-4">
                    <span className="block text-2xl font-bold text-sky-400">14 Matched</span>
                    <span className="text-xs text-slate-400">Target Tech Skills</span>
                  </div>
                  <div className="border-l border-slate-700 pl-4">
                    <span className="block text-2xl font-bold text-amber-400">3 Fixes</span>
                    <span className="text-xs text-slate-400">Action Items</span>
                  </div>
                </div>
              </div>

              {/* Graphic Preview Visual */}
              <div className="w-full md:w-80 rounded-xl bg-slate-800/80 border border-slate-700 p-5 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-700 pb-3">
                  <div className="flex items-center gap-2">
                    <div className="h-3 w-3 rounded-full bg-rose-500" />
                    <div className="h-3 w-3 rounded-full bg-amber-500" />
                    <div className="h-3 w-3 rounded-full bg-emerald-500" />
                  </div>
                  <span className="text-[11px] font-mono text-slate-400">ats_check.json</span>
                </div>
                <div className="space-y-2 text-xs font-mono">
                  <div className="flex justify-between text-slate-300">
                    <span>skills_match:</span>
                    <span className="text-emerald-400">95%</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>keyword_density:</span>
                    <span className="text-emerald-400">88%</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>layout_parse:</span>
                    <span className="text-emerald-400">PASSED</span>
                  </div>
                  <div className="pt-2 border-t border-slate-700 text-slate-400">
                    Status: <span className="text-emerald-300">Verified Compatible</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="border-y border-slate-200 bg-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center divide-y md:divide-y-0 md:divide-x divide-slate-100">
            <div className="space-y-1">
              <span className="text-4xl font-extrabold text-[#1E3A5F]">10,000+</span>
              <p className="text-sm font-semibold text-slate-900">Opportunities Indexed</p>
              <p className="text-xs text-slate-500">Verified vacancies across top tech hubs</p>
            </div>
            <div className="space-y-1 pt-6 md:pt-0">
              <span className="text-4xl font-extrabold text-blue-600">95%</span>
              <p className="text-sm font-semibold text-slate-900">ATS Accuracy Rate</p>
              <p className="text-xs text-slate-500">Benchmarked across major industry ATS filters</p>
            </div>
            <div className="space-y-1 pt-6 md:pt-0">
              <span className="text-4xl font-extrabold text-emerald-600">3.8x</span>
              <p className="text-sm font-semibold text-slate-900">Interview Rate Increase</p>
              <p className="text-xs text-slate-500">Reported by candidates with score &gt;80</p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="py-20 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-xs font-bold uppercase tracking-wider text-blue-600">Simple 3-Step Process</h2>
            <h3 className="text-3xl font-bold text-slate-900 mt-2">How SmartHire AI Works</h3>
            <p className="text-sm text-slate-500 mt-2">
              Designed to connect candidate talents with employer expectations effortlessly.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
            {/* For Job Seekers */}
            <div className="rounded-2xl border border-slate-200 bg-white p-8 space-y-6 shadow-sm">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold">
                <Users className="h-4 w-4" /> For Job Seekers
              </div>

              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="h-8 w-8 rounded-full bg-[#1E3A5F] text-white flex items-center justify-center font-bold text-sm shrink-0">
                    1
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-slate-900">Upload & Parse Resume</h4>
                    <p className="text-xs text-slate-500 mt-1">
                      Upload your PDF or DOCX file. Our engine parses sections, skills, work history, and formatting standards instantly.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="h-8 w-8 rounded-full bg-[#1E3A5F] text-white flex items-center justify-center font-bold text-sm shrink-0">
                    2
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-slate-900">Get Your ATS Score & Recommendations</h4>
                    <p className="text-xs text-slate-500 mt-1">
                      Inspect component breakdowns, see missing keywords, and follow concrete prioritized suggestions to improve your ranking.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="h-8 w-8 rounded-full bg-[#1E3A5F] text-white flex items-center justify-center font-bold text-sm shrink-0">
                    3
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-slate-900">Apply to Matching Jobs</h4>
                    <p className="text-xs text-slate-500 mt-1">
                      Discover vacancies curated for your exact skill profile with real compatibility scores and track applications in real time.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* For Recruiters */}
            <div className="rounded-2xl border border-slate-200 bg-white p-8 space-y-6 shadow-sm">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-50 text-sky-700 text-xs font-bold">
                <Building className="h-4 w-4" /> For Recruiters & Hiring Managers
              </div>

              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="h-8 w-8 rounded-full bg-sky-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
                    1
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-slate-900">Post Vacancies with Precision Requirements</h4>
                    <p className="text-xs text-slate-500 mt-1">
                      Specify required vs. preferred skills, experience bands, compensation, and work arrangements in seconds.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="h-8 w-8 rounded-full bg-sky-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
                    2
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-slate-900">Automated Candidate Ranking</h4>
                    <p className="text-xs text-slate-500 mt-1">
                      Receive applicants pre-scored with detailed skill compatibility reports, cutting initial screening time by 75%.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="h-8 w-8 rounded-full bg-sky-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
                    3
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-slate-900">Pipeline & Status Management</h4>
                    <p className="text-xs text-slate-500 mt-1">
                      Advance candidates through review, interview, and offer stages with team notes and automatic applicant notifications.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid Section */}
      <section id="features" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-xs font-bold uppercase tracking-wider text-blue-600">Enterprise Grade</h2>
            <h3 className="text-3xl font-bold text-slate-900 mt-2">Engineered for Smart Hiring</h3>
            <p className="text-sm text-slate-500 mt-2">
              Everything you need to optimize candidate conversion and hiring velocity.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div className="p-6 rounded-2xl border border-slate-200/80 bg-slate-50/50 hover:bg-white hover:shadow-md transition-all">
              <div className="h-10 w-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center mb-4">
                <Target className="h-5 w-5" />
              </div>
              <h4 className="text-base font-bold text-slate-900">Deep ATS Scoring</h4>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Evaluates keyword density, heading structure, reverse-chronological order, and semantic relevance across 6 comprehensive dimensions.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-slate-200/80 bg-slate-50/50 hover:bg-white hover:shadow-md transition-all">
              <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center mb-4">
                <Sparkles className="h-5 w-5" />
              </div>
              <h4 className="text-base font-bold text-slate-900">Smart Job Matching</h4>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Matches candidate skill matrices against job requirements in real time, calculating transparent compatibility percentages.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-slate-200/80 bg-slate-50/50 hover:bg-white hover:shadow-md transition-all">
              <div className="h-10 w-10 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center mb-4">
                <FileCheck className="h-5 w-5" />
              </div>
              <h4 className="text-base font-bold text-slate-900">Format & Section Validation</h4>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Flags unparseable fonts, nested tables, missing contact fields, and formatting issues that cause ATS scanners to reject resumes.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-slate-200/80 bg-slate-50/50 hover:bg-white hover:shadow-md transition-all">
              <div className="h-10 w-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center mb-4">
                <BarChart3 className="h-5 w-5" />
              </div>
              <h4 className="text-base font-bold text-slate-900">Interactive Pipeline Analytics</h4>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Visual charts for applications over time, stage distribution, score trajectories, and applicant volume per job.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-slate-200/80 bg-slate-50/50 hover:bg-white hover:shadow-md transition-all">
              <div className="h-10 w-10 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center mb-4">
                <Search className="h-5 w-5" />
              </div>
              <h4 className="text-base font-bold text-slate-900">Multi-Parametric Job Search</h4>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Filter by title, required tech stack, compensation bands, remote/hybrid status, and experience bands seamlessly.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-slate-200/80 bg-slate-50/50 hover:bg-white hover:shadow-md transition-all">
              <div className="h-10 w-10 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center mb-4">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h4 className="text-base font-bold text-slate-900">Candidate Privacy & Security</h4>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Full compliance with data privacy, secure resume storage, and complete control over your profile and application history.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="py-20 bg-slate-50 border-t border-slate-200">
        <div className="max-w-4xl mx-auto px-4 text-center space-y-6">
          <h2 className="text-xs font-bold uppercase tracking-wider text-blue-600">Our Mission</h2>
          <h3 className="text-3xl font-bold text-slate-900">
            Bridging the Gap Between Talent and Opportunity
          </h3>
          <p className="text-base text-slate-600 leading-relaxed">
            Every day, qualified candidates are screened out by automated ATS filters simply due to phrasing discrepancies, while recruiters spend hours sifting through unformatted documents. SmartHire AI was built to create transparency: giving applicants direct feedback on their resumes while giving recruiters verified, compatible candidate pipelines.
          </p>
        </div>
      </section>

      {/* Call To Action Banner */}
      <section className="py-20 bg-[#1E3A5F] text-white">
        <div className="max-w-5xl mx-auto px-4 text-center space-y-6">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Ready to Accelerate Your Career or Hiring?
          </h2>
          <p className="text-slate-300 max-w-xl mx-auto text-base">
            Join thousands of professionals and top recruiting teams leveraging intelligent ATS scoring today.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link to="/register?role=job_seeker" className="w-full sm:w-auto">
              <Button size="lg" className="w-full sm:w-auto bg-blue-500 hover:bg-blue-600 text-white font-semibold h-12 px-8">
                Create Free Seeker Account
              </Button>
            </Link>
            <Link to="/register?role=recruiter" className="w-full sm:w-auto">
              <Button size="lg" variant="outline" className="w-full sm:w-auto bg-white/10 text-white border-white/20 hover:bg-white/20 h-12 px-8">
                Start Hiring as Recruiter
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </LandingLayout>
  )
}

export default LandingPage
