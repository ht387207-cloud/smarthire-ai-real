import React, { useState, useEffect } from 'react'
import { Job, Resume } from '@/types'
import { listResumes } from '@/api/resumes'
import { applyForJob } from '@/api/applications'
import { saveJob, unsaveJob } from '@/api/saved-jobs'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import {
  Building2,
  MapPin,
  Clock,
  Briefcase,
  DollarSign,
  Bookmark,
  Calendar,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Share2,
  Send,
  Users,
} from 'lucide-react'
import {
  formatDate,
  formatSalary,
  getWorkModeLabel,
  getEmploymentTypeLabel,
  getExperienceLevelLabel,
} from '@/lib/utils'
import toast from 'react-hot-toast'

export interface JobDetailProps {
  job: Job
  onApplied?: () => void
  className?: string
}

export const JobDetail: React.FC<JobDetailProps> = ({ job, onApplied, className }) => {
  const [isSaved, setIsSaved] = useState(Boolean(job.is_saved))
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false)
  const [resumes, setResumes] = useState<Resume[]>([])
  const [selectedResumeId, setSelectedResumeId] = useState<string>('')
  const [coverLetter, setCoverLetter] = useState<string>('')
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [hasApplied, setHasApplied] = useState<boolean>(Boolean(job.has_applied))

  useEffect(() => {
    setIsSaved(Boolean(job.is_saved))
    setHasApplied(Boolean(job.has_applied))
  }, [job])

  useEffect(() => {
    const fetchUserResumes = async () => {
      try {
        const list = await listResumes()
        setResumes(list)
        const active = list.find((r) => r.is_active)
        if (active) {
          setSelectedResumeId(active.id)
        } else if (list.length > 0) {
          setSelectedResumeId(list[0].id)
        }
      } catch {
        // Handle gracefully
      }
    }
    fetchUserResumes()
  }, [])

  const handleSaveToggle = async () => {
    try {
      if (isSaved) {
        await unsaveJob(job.id)
        setIsSaved(false)
        toast.success('Job removed from saved jobs')
      } else {
        await saveJob(job.id)
        setIsSaved(true)
        toast.success('Job saved to your bookmarks')
      }
    } catch (err: any) {
      toast.error(err.message || 'Could not update bookmark')
    }
  }

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedResumeId) {
      toast.error('Please select or upload a resume to apply.')
      return
    }

    setIsSubmitting(true)
    try {
      await applyForJob(job.id, {
        resume_id: selectedResumeId,
        cover_letter: coverLetter,
      })
      toast.success('Application submitted successfully!')
      setHasApplied(true)
      setIsApplyModalOpen(false)
      if (onApplied) onApplied()
    } catch (err: any) {
      toast.error(err.message || 'Failed to submit application.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: job.title,
        text: `Check out this opening for ${job.title} at ${job.company_name} on SmartHire AI!`,
        url: window.location.href,
      })
    } else {
      navigator.clipboard.writeText(window.location.href)
      toast.success('Job link copied to clipboard!')
    }
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header Banner Card */}
      <Card className="border-slate-200">
        <CardContent className="p-6 md:p-8 space-y-6">
          <div className="flex flex-col md:flex-row items-start justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="h-16 w-16 rounded-2xl bg-gradient-to-tr from-[#1E3A5F] to-blue-600 flex items-center justify-center text-white text-2xl font-bold shrink-0 shadow-sm">
                {job.company_name ? job.company_name.charAt(0).toUpperCase() : <Building2 className="h-8 w-8" />}
              </div>
              <div>
                <h1 className="text-xl md:text-2xl font-bold text-slate-900">{job.title}</h1>
                <p className="text-sm font-semibold text-blue-600 mt-1">{job.company_name}</p>

                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 mt-3">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-4 w-4 text-slate-400" />
                    {job.location || 'Remote'}
                  </span>
                  <span className="flex items-center gap-1">
                    <Briefcase className="h-4 w-4 text-slate-400" />
                    {getWorkModeLabel(job.work_mode)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-4 w-4 text-slate-400" />
                    {getEmploymentTypeLabel(job.employment_type)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Users className="h-4 w-4 text-slate-400" />
                    {job.vacancies || 1} {job.vacancies === 1 ? 'Opening' : 'Openings'}
                  </span>
                </div>
              </div>
            </div>

            {/* CTAs */}
            <div className="flex items-center gap-2 w-full md:w-auto justify-end">
              <button
                type="button"
                onClick={handleShare}
                className="p-2.5 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-700 transition-colors"
                title="Share job opening"
              >
                <Share2 className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={handleSaveToggle}
                className={`p-2.5 rounded-xl border transition-colors ${
                  isSaved
                    ? 'bg-blue-50 border-blue-200 text-blue-600'
                    : 'border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-700'
                }`}
                title={isSaved ? 'Job Bookmarked' : 'Bookmark Job'}
              >
                <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-blue-600' : ''}`} />
              </button>

              <Button
                size="lg"
                onClick={() => setIsApplyModalOpen(true)}
                disabled={hasApplied}
                className="flex-1 md:flex-initial"
              >
                {hasApplied ? 'Applied' : 'Apply Now'}
              </Button>
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-100">
            <div className="p-3 bg-slate-50 rounded-xl">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                Compensation
              </span>
              <span className="text-sm font-bold text-slate-800">
                {formatSalary(job.salary_min, job.salary_max, job.salary_currency)}
              </span>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                Experience
              </span>
              <span className="text-sm font-bold text-slate-800">
                {getExperienceLevelLabel(job.experience_level)}
              </span>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                Posted Date
              </span>
              <span className="text-sm font-bold text-slate-800">{formatDate(job.posted_at)}</span>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                Deadline
              </span>
              <span className="text-sm font-bold text-slate-800">
                {job.application_deadline ? formatDate(job.application_deadline) : 'Rolling hiring'}
              </span>
            </div>
          </div>

          {/* AI Match Overview if available */}
          {job.match_percentage !== undefined && (
            <div className="rounded-xl border border-blue-100 bg-gradient-to-r from-blue-50 to-sky-50 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-blue-600" />
                  <span className="text-xs font-bold text-blue-900">
                    SmartMatch Compatibility: {Math.round(job.match_percentage)}%
                  </span>
                </div>
                <span className="text-xs font-semibold text-blue-700">
                  {job.match_percentage >= 80 ? 'High Candidate Fit' : 'Moderate Alignment'}
                </span>
              </div>
              {job.match_details?.explanation && (
                <p className="text-xs text-blue-800 leading-relaxed">
                  {job.match_details.explanation}
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Main Details Body */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Description & Responsibilities */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardContent className="p-6 md:p-8 space-y-6">
              <div>
                <h3 className="text-base font-bold text-slate-900 mb-3">About the Role</h3>
                <div className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                  {job.description}
                </div>
              </div>

              {job.responsibilities && (
                <div className="pt-4 border-t border-slate-100">
                  <h3 className="text-base font-bold text-slate-900 mb-3">Key Responsibilities</h3>
                  <div className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                    {job.responsibilities}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Requirements & Skills Sidebar */}
        <div className="space-y-6">
          <Card>
            <CardContent className="p-6 space-y-5">
              <div>
                <h4 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-blue-600" />
                  Required Skills
                </h4>
                <div className="flex flex-wrap gap-2">
                  {job.required_skills?.map((skill, index) => (
                    <Badge key={index} variant="default" size="md">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>

              {job.preferred_skills && job.preferred_skills.length > 0 && (
                <div className="pt-4 border-t border-slate-100">
                  <h4 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-amber-500" />
                    Nice to Have Skills
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {job.preferred_skills.map((skill, index) => (
                      <Badge key={index} variant="warning" size="md">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-slate-100 space-y-2 text-xs text-slate-500">
                <p>
                  <strong className="text-slate-700">Min Experience:</strong>{' '}
                  {job.min_experience_years || 0} years
                </p>
                {job.max_experience_years && (
                  <p>
                    <strong className="text-slate-700">Max Experience:</strong>{' '}
                    {job.max_experience_years} years
                  </p>
                )}
                <p>
                  <strong className="text-slate-700">Work Mode:</strong>{' '}
                  {getWorkModeLabel(job.work_mode)}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Application Submission Modal */}
      <Modal
        isOpen={isApplyModalOpen}
        onClose={() => setIsApplyModalOpen(false)}
        title={`Apply to ${job.title}`}
        description={`Submit your profile and resume to ${job.company_name}`}
        maxWidth="lg"
      >
        <form onSubmit={handleApplySubmit} className="space-y-5 mt-2">
          {/* Resume Picker */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Select Resume <span className="text-rose-500">*</span>
            </label>
            {resumes.length > 0 ? (
              <Select
                options={resumes.map((r) => ({
                  value: r.id,
                  label: `${r.original_filename} (${formatDate(r.uploaded_at)}) ${
                    r.is_active ? '— Active' : ''
                  }`,
                }))}
                value={selectedResumeId}
                onChange={(e) => setSelectedResumeId(e.target.value)}
                placeholder="Choose a resume"
                required
              />
            ) : (
              <div className="p-4 rounded-xl border border-amber-200 bg-amber-50 text-xs text-amber-800">
                You haven't uploaded a resume yet. Please visit the Resume Analyzer to upload one before applying.
              </div>
            )}
          </div>

          {/* Cover Letter */}
          <div>
            <Textarea
              label="Cover Note or Message (Optional)"
              placeholder="Introduce yourself, highlight specific accomplishments, or explain why you are an ideal fit for this role..."
              rows={4}
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
            />
          </div>

          {/* Footer Submit */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsApplyModalOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              isLoading={isSubmitting}
              disabled={resumes.length === 0}
              leftIcon={<Send className="h-4 w-4" />}
            >
              Confirm Application
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

export default JobDetail
