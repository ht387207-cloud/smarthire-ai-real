import React from 'react'
import { Link } from 'react-router-dom'
import { Job } from '@/types'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import {
  Building2,
  MapPin,
  Clock,
  DollarSign,
  Bookmark,
  Sparkles,
  ArrowRight,
  Briefcase,
} from 'lucide-react'
import {
  formatDate,
  formatSalary,
  getWorkModeLabel,
  getEmploymentTypeLabel,
  getExperienceLevelLabel,
  getScoreColor,
} from '@/lib/utils'

export interface JobCardProps {
  job: Job
  onApply?: (job: Job) => void
  onSaveToggle?: (job: Job) => void
  isSaved?: boolean
  showMatchScore?: boolean
  className?: string
}

export const JobCard: React.FC<JobCardProps> = ({
  job,
  onApply,
  onSaveToggle,
  isSaved = false,
  showMatchScore = true,
  className,
}) => {
  const matchScore = job.match_percentage

  return (
    <Card className={`hover:border-blue-200 hover:shadow-md transition-all duration-200 ${className}`}>
      <CardContent className="p-5 space-y-4">
        {/* Top Header Row */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            {/* Company Avatar / Logo */}
            <div className="h-12 w-12 rounded-xl bg-gradient-to-tr from-[#1E3A5F] to-blue-600 flex items-center justify-center text-white shrink-0 shadow-sm font-bold text-lg">
              {job.company_name ? job.company_name.charAt(0).toUpperCase() : <Building2 className="h-6 w-6" />}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-bold text-slate-900 hover:text-blue-600 transition-colors">
                  <Link to={`/seeker/find-jobs?jobId=${job.id}`}>{job.title}</Link>
                </h3>
                {job.is_sample && (
                  <span className="text-[10px] font-semibold uppercase tracking-wider bg-purple-50 text-purple-700 px-2 py-0.5 rounded border border-purple-200">
                    Featured
                  </span>
                )}
              </div>
              <p className="text-xs font-semibold text-slate-600 mt-0.5">{job.company_name}</p>

              {/* Meta pills */}
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-2">
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                  {job.location || 'Remote'}
                </span>
                <span className="flex items-center gap-1">
                  <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                  {getWorkModeLabel(job.work_mode)}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  {getEmploymentTypeLabel(job.employment_type)}
                </span>
              </div>
            </div>
          </div>

          {/* Right Side: Match Gauge & Bookmark */}
          <div className="flex items-center gap-2 shrink-0">
            {showMatchScore && matchScore !== undefined && matchScore !== null && (
              <div
                className={`flex flex-col items-center justify-center px-2.5 py-1.5 rounded-xl border ${
                  matchScore >= 80
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : matchScore >= 60
                    ? 'bg-amber-50 border-amber-200 text-amber-700'
                    : 'bg-slate-100 border-slate-200 text-slate-700'
                }`}
                title="AI Compatibility Match Score"
              >
                <div className="flex items-center gap-1">
                  <Sparkles className="h-3 w-3" />
                  <span className="text-xs font-extrabold">{Math.round(matchScore)}%</span>
                </div>
                <span className="text-[9px] uppercase tracking-wider font-semibold opacity-80">Match</span>
              </div>
            )}

            {onSaveToggle && (
              <button
                type="button"
                onClick={() => onSaveToggle(job)}
                className={`p-2 rounded-lg border transition-colors ${
                  isSaved || job.is_saved
                    ? 'bg-blue-50 border-blue-200 text-blue-600'
                    : 'border-slate-200 text-slate-400 hover:text-slate-600 hover:bg-slate-50'
                }`}
                title={isSaved || job.is_saved ? 'Unsave Job' : 'Save Job'}
              >
                <Bookmark className={`h-4 w-4 ${isSaved || job.is_saved ? 'fill-blue-600' : ''}`} />
              </button>
            )}
          </div>
        </div>

        {/* Salary & Experience row */}
        <div className="flex flex-wrap items-center justify-between text-xs pt-1 border-t border-slate-50 text-slate-600">
          <div className="flex items-center gap-1 font-semibold text-slate-800">
            <DollarSign className="h-3.5 w-3.5 text-emerald-600" />
            <span>{formatSalary(job.salary_min, job.salary_max, job.salary_currency)}</span>
          </div>
          <span className="text-slate-400">{getExperienceLevelLabel(job.experience_level)}</span>
        </div>

        {/* Required Skills Badges */}
        {job.required_skills && job.required_skills.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {job.required_skills.slice(0, 4).map((skill, index) => (
              <Badge key={index} variant="default" size="sm">
                {skill}
              </Badge>
            ))}
            {job.required_skills.length > 4 && (
              <span className="text-[10px] font-medium text-slate-400 px-1">
                +{job.required_skills.length - 4} more
              </span>
            )}
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
          <span className="text-slate-400">
            Posted {formatDate(job.posted_at)}
            {job.application_deadline && ` • Deadline: ${formatDate(job.application_deadline)}`}
          </span>

          <div className="flex items-center gap-2">
            <Link to={`/seeker/find-jobs?jobId=${job.id}`}>
              <Button variant="ghost" size="sm" className="text-blue-600 hover:text-blue-800">
                View Details
              </Button>
            </Link>
            {onApply && (
              <Button
                size="sm"
                onClick={() => onApply(job)}
                disabled={job.has_applied}
                rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
              >
                {job.has_applied ? 'Applied' : 'Apply Now'}
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default JobCard
