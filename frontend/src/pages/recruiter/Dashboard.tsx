import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { getRecruiterDashboard, getRecruiterCharts, RecruiterChartsResponse } from '@/api/dashboard'
import { getMyJobs } from '@/api/jobs'
import { searchCandidates } from '@/api/candidates'
import { RecruiterDashboardStats, Job, Application } from '@/types'
import { RecruiterLayout } from '@/components/layout/RecruiterLayout'
import { StatCard } from '@/components/ui/StatCard'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { ApplicantsPerJob } from '@/components/charts/ApplicantsPerJob'
import { StatusDistribution } from '@/components/charts/StatusDistribution'
import { SkeletonCard, SkeletonRow } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import {
  Briefcase,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  PlusCircle,
  FileSpreadsheet,
  Search,
  Sparkles,
  ArrowRight,
  TrendingUp,
} from 'lucide-react'
import { formatDate, getStatusColor, getStatusLabel } from '@/lib/utils'

export const RecruiterDashboard: React.FC = () => {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [stats, setStats] = useState<RecruiterDashboardStats | null>(null)
  const [charts, setCharts] = useState<RecruiterChartsResponse | null>(null)
  const [recentJobs, setRecentJobs] = useState<Job[]>([])
  const [recentApplicants, setRecentApplicants] = useState<Application[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(true)

  useEffect(() => {
    const fetchDashboard = async () => {
      setIsLoading(true)
      try {
        const [statsData, chartsData, jobsData, candData] = await Promise.allSettled([
          getRecruiterDashboard(),
          getRecruiterCharts(),
          getMyJobs({ page: 1, page_size: 5 }),
          searchCandidates({ page: 1, page_size: 5 }),
        ])

        if (statsData.status === 'fulfilled') setStats(statsData.value)
        if (chartsData.status === 'fulfilled') setCharts(chartsData.value)
        if (jobsData.status === 'fulfilled') setRecentJobs(jobsData.value.items || [])
        if (candData.status === 'fulfilled') setRecentApplicants(Array.isArray(candData.value) ? candData.value : [])
      } catch {
        // Handled gracefully
      } finally {
        setIsLoading(false)
      }
    }
    fetchDashboard()
  }, [])

  return (
    <RecruiterLayout>
      <div className="space-y-8 fade-in">
        {/* Welcome Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              Recruiting Command Center
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Welcome back, {user?.full_name || 'Hiring Manager'}. Manage candidate flow and active requisitions.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link to="/recruiter/post-job">
              <Button leftIcon={<PlusCircle className="h-4 w-4" />}>Post a Vacancy</Button>
            </Link>
            <Link to="/recruiter/search-candidates">
              <Button variant="outline" leftIcon={<Search className="h-4 w-4" />}>
                Source Talent
              </Button>
            </Link>
          </div>
        </div>

        {/* 6 Stats Row */}
        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            <StatCard
              label="Total Jobs"
              value={stats?.total_jobs || recentJobs.length || 0}
              icon={<Briefcase className="h-4 w-4" />}
              color="navy"
              onClick={() => navigate('/recruiter/manage-jobs')}
            />
            <StatCard
              label="Active Postings"
              value={stats?.active_jobs || 0}
              icon={<TrendingUp className="h-4 w-4" />}
              color="blue"
              onClick={() => navigate('/recruiter/manage-jobs?status=published')}
            />
            <StatCard
              label="Total Applicants"
              value={stats?.total_applicants || recentApplicants.length || 0}
              icon={<Users className="h-4 w-4" />}
              color="purple"
              onClick={() => navigate('/recruiter/applicants')}
            />
            <StatCard
              label="New Submissions"
              value={stats?.new_applications || 0}
              icon={<Clock className="h-4 w-4" />}
              color="amber"
              onClick={() => navigate('/recruiter/applicants?status=applied')}
            />
            <StatCard
              label="Shortlisted"
              value={stats?.shortlisted_count || 0}
              icon={<CheckCircle2 className="h-4 w-4" />}
              color="emerald"
              onClick={() => navigate('/recruiter/applicants?status=shortlisted')}
            />
            <StatCard
              label="Declined"
              value={stats?.rejected_count || 0}
              icon={<XCircle className="h-4 w-4" />}
              color="rose"
              onClick={() => navigate('/recruiter/applicants?status=rejected')}
            />
          </div>
        )}

        {/* Quick Actions Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Link to="/recruiter/post-job">
            <div className="p-4 rounded-xl border border-slate-200/80 bg-white hover:border-sky-400 hover:shadow-sm transition-all flex items-center gap-3 group">
              <div className="p-2.5 rounded-lg bg-sky-50 text-sky-600 group-hover:scale-105 transition-transform">
                <PlusCircle className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-800">Post Vacancy</h4>
                <p className="text-[11px] text-slate-400">Create new role</p>
              </div>
            </div>
          </Link>

          <Link to="/recruiter/manage-jobs">
            <div className="p-4 rounded-xl border border-slate-200/80 bg-white hover:border-sky-400 hover:shadow-sm transition-all flex items-center gap-3 group">
              <div className="p-2.5 rounded-lg bg-blue-50 text-blue-600 group-hover:scale-105 transition-transform">
                <FileSpreadsheet className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-800">Manage Jobs</h4>
                <p className="text-[11px] text-slate-400">Edit and close roles</p>
              </div>
            </div>
          </Link>

          <Link to="/recruiter/applicants">
            <div className="p-4 rounded-xl border border-slate-200/80 bg-white hover:border-sky-400 hover:shadow-sm transition-all flex items-center gap-3 group">
              <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-600 group-hover:scale-105 transition-transform">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-800">Review Pipeline</h4>
                <p className="text-[11px] text-slate-400">View applicants</p>
              </div>
            </div>
          </Link>

          <Link to="/recruiter/search-candidates">
            <div className="p-4 rounded-xl border border-slate-200/80 bg-white hover:border-sky-400 hover:shadow-sm transition-all flex items-center gap-3 group">
              <div className="p-2.5 rounded-lg bg-purple-50 text-purple-600 group-hover:scale-105 transition-transform">
                <Search className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-800">Candidate Search</h4>
                <p className="text-[11px] text-slate-400">Skill filtering</p>
              </div>
            </div>
          </Link>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Applicant Volume per Opening</CardTitle>
            </CardHeader>
            <CardContent>
              <ApplicantsPerJob data={charts?.applicants_per_job} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Applicant Stage Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <StatusDistribution data={charts?.status_distribution} />
            </CardContent>
          </Card>
        </div>

        {/* Dual Sections: Recent Applicants & Active Jobs */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Recent Applicants */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="text-base">Recent Applicants</CardTitle>
              <Link to="/recruiter/applicants">
                <Button variant="ghost" size="sm" rightIcon={<ArrowRight className="h-3 w-3" />}>
                  All Applicants
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              {recentApplicants.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {recentApplicants.map((app) => (
                    <div
                      key={app.id}
                      className="p-4 hover:bg-slate-50/60 transition-colors flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <Link
                          to={`/recruiter/candidates?candidateId=${app.id}`}
                          className="font-bold text-slate-900 hover:text-sky-600"
                        >
                          {app.seeker?.full_name || 'Applicant'}
                        </Link>
                        <p className="text-slate-500 mt-0.5">Applied to {app.job?.title || 'Open Position'}</p>
                      </div>

                      <div className="flex items-center gap-2">
                        {app.compatibility_score !== undefined && (
                          <span className="font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                            {Math.round(app.compatibility_score)}%
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded-full font-semibold border ${getStatusColor(
                            app.status
                          )}`}
                        >
                          {getStatusLabel(app.status)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center">
                  <EmptyState
                    icon={<Users className="h-6 w-6" />}
                    title="No Recent Applicants"
                    description="Incoming applications will appear here as candidates submit resumes."
                  />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Active Job Requisitions */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="text-base">Active Postings</CardTitle>
              <Link to="/recruiter/manage-jobs">
                <Button variant="ghost" size="sm" rightIcon={<ArrowRight className="h-3 w-3" />}>
                  Manage All
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              {recentJobs.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {recentJobs.map((job) => (
                    <div
                      key={job.id}
                      className="p-4 hover:bg-slate-50/60 transition-colors flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <h4 className="font-bold text-slate-900">{job.title}</h4>
                        <p className="text-slate-400 mt-0.5">
                          {job.location} • {formatDate(job.posted_at)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full font-semibold border ${getStatusColor(
                            job.status
                          )}`}
                        >
                          {getStatusLabel(job.status)}
                        </span>
                        <Link to={`/recruiter/applicants?jobId=${job.id}`}>
                          <Button size="sm" variant="outline">
                            Candidates
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center">
                  <EmptyState
                    icon={<Briefcase className="h-6 w-6" />}
                    title="No Jobs Posted"
                    description="Create your first job posting to start matching with candidate profiles."
                    actionLabel="Post Job"
                    onAction={() => navigate('/recruiter/post-job')}
                  />
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </RecruiterLayout>
  )
}

export default RecruiterDashboard
