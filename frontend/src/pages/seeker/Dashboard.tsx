import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { getSeekerDashboard, getSeekerCharts, SeekerChartsResponse } from '@/api/dashboard'
import { getRecommendedJobs } from '@/api/jobs'
import { getMyApplications } from '@/api/applications'
import { getAnalysisHistory } from '@/api/analyzer'
import {
  SeekerDashboardStats,
  Job,
  Application,
  ResumeAnalysis,
} from '@/types'
import { SeekerLayout } from '@/components/layout/SeekerLayout'
import { StatCard } from '@/components/ui/StatCard'
import { Button } from '@/components/ui/Button'
import { Progress } from '@/components/ui/Progress'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { JobCard } from '@/components/jobs/JobCard'
import { ApplicationsOverTime } from '@/components/charts/ApplicationsOverTime'
import { StatusDistribution } from '@/components/charts/StatusDistribution'
import { SkeletonCard, SkeletonText } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import {
  Briefcase,
  Award,
  Users,
  CheckCircle2,
  Upload,
  Search,
  FileSearch,
  User,
  ArrowRight,
  Sparkles,
  AlertCircle,
  Clock,
} from 'lucide-react'
import { formatDate, getStatusColor, getStatusLabel } from '@/lib/utils'

export const SeekerDashboard: React.FC = () => {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [stats, setStats] = useState<SeekerDashboardStats | null>(null)
  const [charts, setCharts] = useState<SeekerChartsResponse | null>(null)
  const [recommendedJobs, setRecommendedJobs] = useState<Job[]>([])
  const [recentApplications, setRecentApplications] = useState<Application[]>([])
  const [latestAnalysis, setLatestAnalysis] = useState<ResumeAnalysis | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)

  // Time-based greeting
  const getGreeting = () => {
    const hour = new Date().getHours()
    if (hour < 12) return 'Good morning'
    if (hour < 18) return 'Good afternoon'
    return 'Good evening'
  }

  useEffect(() => {
    const loadDashboardData = async () => {
      setIsLoading(true)
      try {
        const [statsData, chartsData, jobsData, appsData, historyData] = await Promise.allSettled([
          getSeekerDashboard(),
          getSeekerCharts(),
          getRecommendedJobs(3),
          getMyApplications({ page: 1, page_size: 5 }),
          getAnalysisHistory(),
        ])

        if (statsData.status === 'fulfilled') setStats(statsData.value)
        if (chartsData.status === 'fulfilled') setCharts(chartsData.value)
        if (jobsData.status === 'fulfilled') setRecommendedJobs(jobsData.value)
        if (appsData.status === 'fulfilled') setRecentApplications(Array.isArray(appsData.value) ? appsData.value.slice(0, 5) : [])
        if (historyData.status === 'fulfilled' && historyData.value.length > 0) {
          setLatestAnalysis(historyData.value[0])
        }
      } catch {
        // Fallback gracefully
      } finally {
        setIsLoading(false)
      }
    }

    loadDashboardData()
  }, [])

  const profileCompletion = stats?.profile_completion || 75

  return (
    <SeekerLayout>
      <div className="space-y-8 fade-in">
        {/* Welcome Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              {getGreeting()}, {user?.full_name || 'Job Seeker'}!
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Here is what is happening with your applications and resume scores today.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Link to="/seeker/find-jobs">
              <Button leftIcon={<Search className="h-4 w-4" />}>Explore Jobs</Button>
            </Link>
            <Link to="/seeker/resume-analyzer">
              <Button variant="outline" leftIcon={<FileSearch className="h-4 w-4" />}>
                Analyze Resume
              </Button>
            </Link>
          </div>
        </div>

        {/* Profile Completion Bar */}
        {profileCompletion < 100 && (
          <div className="rounded-xl border border-blue-100 bg-gradient-to-r from-blue-50 to-indigo-50 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
            <div className="space-y-1.5 flex-1">
              <div className="flex items-center justify-between sm:justify-start gap-3">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-900">
                  Profile Optimization Status
                </span>
                <span className="text-xs font-bold text-blue-700">{profileCompletion}% Complete</span>
              </div>
              <p className="text-xs text-slate-600 max-w-xl">
                Completing education, work experience, and verified skills raises your AI candidate visibility to recruiters by 3.4x.
              </p>
              <div className="w-full max-w-md pt-1">
                <Progress value={profileCompletion} size="sm" variant="primary" />
              </div>
            </div>
            <Link to="/seeker/profile" className="shrink-0">
              <Button size="sm" variant="secondary" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                Complete Profile
              </Button>
            </Link>
          </div>
        )}

        {/* Stats Row */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Recommended Jobs"
              value={stats?.recommended_jobs_count || recommendedJobs.length || 0}
              icon={<Sparkles className="h-5 w-5" />}
              color="blue"
              description="Tailored to your skills"
              onClick={() => navigate('/seeker/find-jobs')}
            />
            <StatCard
              label="Total Applications"
              value={stats?.total_applications || recentApplications.length || 0}
              icon={<Briefcase className="h-5 w-5" />}
              color="navy"
              description="Submitted positions"
              onClick={() => navigate('/seeker/applications')}
            />
            <StatCard
              label="Shortlisted / Review"
              value={stats?.shortlisted_count || 0}
              icon={<CheckCircle2 className="h-5 w-5" />}
              color="emerald"
              description="Positive recruiter responses"
              onClick={() => navigate('/seeker/applications?status=shortlisted')}
            />
            <StatCard
              label="Latest ATS Score"
              value={
                stats?.latest_ats_score
                  ? `${stats.latest_ats_score}/100`
                  : latestAnalysis
                  ? `${latestAnalysis.total_score}/100`
                  : '--'
              }
              icon={<Award className="h-5 w-5" />}
              color="purple"
              description="Resume readiness benchmark"
              onClick={() => navigate('/seeker/resume-analyzer')}
            />
          </div>
        )}

        {/* Quick Actions Row */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Quick Actions</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            <Link to="/seeker/resume-analyzer">
              <div className="p-3.5 rounded-xl border border-slate-200/80 bg-white hover:border-blue-400 hover:shadow-sm transition-all flex flex-col items-center text-center gap-2 group">
                <div className="p-2.5 rounded-lg bg-blue-50 text-blue-600 group-hover:scale-105 transition-transform">
                  <Upload className="h-4 w-4" />
                </div>
                <span className="text-xs font-semibold text-slate-800">Upload Resume</span>
              </div>
            </Link>

            <Link to="/seeker/find-jobs">
              <div className="p-3.5 rounded-xl border border-slate-200/80 bg-white hover:border-blue-400 hover:shadow-sm transition-all flex flex-col items-center text-center gap-2 group">
                <div className="p-2.5 rounded-lg bg-sky-50 text-sky-600 group-hover:scale-105 transition-transform">
                  <Search className="h-4 w-4" />
                </div>
                <span className="text-xs font-semibold text-slate-800">Find Jobs</span>
              </div>
            </Link>

            <Link to="/seeker/resume-analyzer">
              <div className="p-3.5 rounded-xl border border-slate-200/80 bg-white hover:border-blue-400 hover:shadow-sm transition-all flex flex-col items-center text-center gap-2 group">
                <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-600 group-hover:scale-105 transition-transform">
                  <FileSearch className="h-4 w-4" />
                </div>
                <span className="text-xs font-semibold text-slate-800">Analyze Resume</span>
              </div>
            </Link>

            <Link to="/seeker/profile">
              <div className="p-3.5 rounded-xl border border-slate-200/80 bg-white hover:border-blue-400 hover:shadow-sm transition-all flex flex-col items-center text-center gap-2 group">
                <div className="p-2.5 rounded-lg bg-purple-50 text-purple-600 group-hover:scale-105 transition-transform">
                  <User className="h-4 w-4" />
                </div>
                <span className="text-xs font-semibold text-slate-800">Edit Profile</span>
              </div>
            </Link>

            <Link to="/seeker/applications">
              <div className="p-3.5 rounded-xl border border-slate-200/80 bg-white hover:border-blue-400 hover:shadow-sm transition-all flex flex-col items-center text-center gap-2 group">
                <div className="p-2.5 rounded-lg bg-amber-50 text-amber-600 group-hover:scale-105 transition-transform">
                  <Clock className="h-4 w-4" />
                </div>
                <span className="text-xs font-semibold text-slate-800">My Applications</span>
              </div>
            </Link>
          </div>
        </div>

        {/* Two Column Layout: Recommended Jobs (Left) & Resume Score / Suggestions (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Recommendations */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Recommended Opportunities</h2>
                <p className="text-xs text-slate-500">Based on your analyzed skills and experience level</p>
              </div>
              <Link to="/seeker/find-jobs">
                <Button variant="ghost" size="sm" rightIcon={<ArrowRight className="h-3 w-3" />}>
                  View All
                </Button>
              </Link>
            </div>

            {isLoading ? (
              <div className="space-y-4">
                <SkeletonCard />
                <SkeletonCard />
              </div>
            ) : recommendedJobs.length > 0 ? (
              <div className="space-y-4">
                {recommendedJobs.map((job) => (
                  <JobCard key={job.id} job={job} />
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="p-6">
                  <EmptyState
                    icon={<Briefcase className="h-6 w-6" />}
                    title="No Job Matches Yet"
                    description="Upload your resume or add skills to your profile to receive personalized AI job recommendations."
                    actionLabel="Upload Resume"
                    onAction={() => navigate('/seeker/resume-analyzer')}
                  />
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right Column: Score & Actionable Suggestions */}
          <div className="space-y-6">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Award className="h-4 w-4 text-emerald-600" />
                    ATS Optimization
                  </CardTitle>
                  <Badge variant={latestAnalysis ? 'success' : 'warning'} size="sm">
                    {latestAnalysis ? `${latestAnalysis.total_score}%` : 'No Score'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 text-xs">
                <p className="text-slate-500 leading-relaxed">
                  Your resume structure is strong. Follow these quick adjustments to improve compatibility:
                </p>

                <div className="space-y-2.5">
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-100 space-y-1">
                    <span className="font-semibold text-slate-800 block">Keywords Alignment</span>
                    <p className="text-slate-500">
                      Add "Microservices Architecture" and "Cloud Native Deployment" to experience descriptions.
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-100 space-y-1">
                    <span className="font-semibold text-slate-800 block">Metric Quantification</span>
                    <p className="text-slate-500">
                      Include measurable percentages or dollar values in your project achievements.
                    </p>
                  </div>
                </div>

                <Link to="/seeker/resume-analyzer" className="block pt-1">
                  <Button variant="outline" size="sm" className="w-full">
                    View Full Score Analysis
                  </Button>
                </Link>
              </CardContent>
            </Card>

            {/* Active Resume Cardlet */}
            {stats?.active_resume && (
              <Card>
                <CardContent className="p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                      Active Resume
                    </span>
                    <Badge variant="primary" size="sm">
                      Default
                    </Badge>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 truncate">
                    {stats.active_resume.original_filename}
                  </h4>
                  <p className="text-xs text-slate-500">
                    Uploaded {formatDate(stats.active_resume.uploaded_at)} • {stats.active_resume.word_count} words
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Applications Over Time</CardTitle>
            </CardHeader>
            <CardContent>
              <ApplicationsOverTime data={charts?.applications_over_time} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Application Status Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              <StatusDistribution data={charts?.status_distribution} />
            </CardContent>
          </Card>
        </div>

        {/* Recent Applications Table */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base">Recent Applications</CardTitle>
              <p className="text-xs text-slate-500 mt-0.5">Your 5 latest job submissions</p>
            </div>
            <Link to="/seeker/applications">
              <Button variant="ghost" size="sm" rightIcon={<ArrowRight className="h-3 w-3" />}>
                All Applications
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {recentApplications.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-y border-slate-100 text-slate-500 font-semibold uppercase tracking-wider">
                    <tr>
                      <th className="px-6 py-3">Role & Company</th>
                      <th className="px-6 py-3">Status</th>
                      <th className="px-6 py-3">Compatibility</th>
                      <th className="px-6 py-3">Applied Date</th>
                      <th className="px-6 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {recentApplications.map((app) => (
                      <tr key={app.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="px-6 py-3.5">
                          <p className="font-semibold text-slate-900">{app.job?.title || 'Position'}</p>
                          <p className="text-slate-400">{app.job?.company_name || 'Organization'}</p>
                        </td>
                        <td className="px-6 py-3.5">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${getStatusColor(
                              app.status
                            )}`}
                          >
                            {getStatusLabel(app.status)}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 font-bold text-slate-900">
                          {app.compatibility_score ? `${Math.round(app.compatibility_score)}%` : '—'}
                        </td>
                        <td className="px-6 py-3.5 text-slate-500">{formatDate(app.applied_at)}</td>
                        <td className="px-6 py-3.5 text-right">
                          <Link to="/seeker/applications">
                            <Button size="sm" variant="ghost">
                              View
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center">
                <EmptyState
                  icon={<Briefcase className="h-6 w-6" />}
                  title="No Applications Submitted"
                  description="Start browsing our verified job feed and apply to matching roles."
                  actionLabel="Find Jobs"
                  onAction={() => navigate('/seeker/find-jobs')}
                />
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </SeekerLayout>
  )
}

export default SeekerDashboard
