import React from 'react'
import { Link } from 'react-router-dom'
import { Application } from '@/types'
import { Card, CardContent } from '@/components/ui/Card'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Sparkles, Calendar, ArrowRight, User } from 'lucide-react'
import { formatDate, getStatusColor, getStatusLabel } from '@/lib/utils'

export interface CandidateCardProps {
  application: Application
  onStatusChange?: (applicationId: string, newStatus: string) => void
  className?: string
}

export const CandidateCard: React.FC<CandidateCardProps> = ({
  application,
  onStatusChange,
  className,
}) => {
  const seeker = application.seeker
  const score = application.compatibility_score

  const candidateName = seeker?.full_name || 'Applicant'
  const headline = seeker?.headline || seeker?.current_title || 'Software Professional'
  const skills = seeker?.skills || []

  const statusOptions = [
    { value: 'applied', label: 'Applied' },
    { value: 'under_review', label: 'Under Review' },
    { value: 'shortlisted', label: 'Shortlisted' },
    { value: 'interview', label: 'Interview' },
    { value: 'offered', label: 'Offered' },
    { value: 'rejected', label: 'Rejected' },
  ]

  return (
    <Card className={`hover:border-slate-300 transition-all ${className}`}>
      <CardContent className="p-5 space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar
              src={seeker?.avatar_url}
              fallback={candidateName}
              size="md"
              className="border-slate-200"
            />
            <div className="min-w-0">
              <h4 className="text-sm font-bold text-slate-900 truncate">{candidateName}</h4>
              <p className="text-xs text-slate-500 truncate">{headline}</p>
              <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-1">
                <span className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  Applied {formatDate(application.applied_at)}
                </span>
                {application.job?.title && (
                  <>
                    <span>•</span>
                    <span className="truncate max-w-[140px] text-slate-600 font-medium">
                      {application.job.title}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Compatibility Score */}
          {score !== undefined && score !== null && (
            <div
              className={`flex items-center gap-1 px-2.5 py-1 rounded-xl border text-xs font-bold shrink-0 ${
                score >= 80
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : score >= 60
                  ? 'bg-amber-50 border-amber-200 text-amber-700'
                  : 'bg-slate-100 border-slate-200 text-slate-700'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{Math.round(score)}%</span>
            </div>
          )}
        </div>

        {/* Skills Preview */}
        {skills.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {skills.slice(0, 5).map((skill, index) => (
              <Badge key={index} variant="default" size="sm">
                {skill}
              </Badge>
            ))}
            {skills.length > 5 && (
              <span className="text-[10px] text-slate-400 self-center">
                +{skills.length - 5} more
              </span>
            )}
          </div>
        )}

        {/* Actions & Status Pipeline Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${getStatusColor(
                application.status
              )}`}
            >
              {getStatusLabel(application.status)}
            </span>

            {onStatusChange && (
              <select
                value={application.status}
                onChange={(e) => onStatusChange(application.id, e.target.value)}
                className="text-xs bg-white border border-slate-200 rounded-md px-2 py-1 text-slate-700 focus:outline-none focus:ring-1 focus:ring-sky-500"
              >
                {statusOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    Move: {opt.label}
                  </option>
                ))}
              </select>
            )}
          </div>

          <Link to={`/recruiter/candidates?candidateId=${application.id}`}>
            <Button size="sm" variant="outline" rightIcon={<ArrowRight className="h-3 w-3" />}>
              View Details
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}

export default CandidateCard
