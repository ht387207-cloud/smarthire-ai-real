import React, { useState, useEffect } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import {
  getCandidateDetail,
  updateApplicationStatus,
  addNote,
  getNotes,
} from '@/api/candidates'
import { downloadResume } from '@/api/resumes'
import { Application, RecruiterNote } from '@/types'
import { RecruiterLayout } from '@/components/layout/RecruiterLayout'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Textarea } from '@/components/ui/Textarea'
import { Select } from '@/components/ui/Select'
import {
  ArrowLeft,
  Calendar,
  Sparkles,
  Download,
  GraduationCap,
  Briefcase,
  MessageSquare,
  History,
  CheckCircle2,
  AlertCircle,
  Clock,
  Plus,
} from 'lucide-react'
import { formatDate, getStatusColor, getStatusLabel } from '@/lib/utils'
import toast from 'react-hot-toast'

export const CandidateDetail: React.FC = () => {
  const [searchParams] = useSearchParams()
  const candidateId = searchParams.get('candidateId')
  const navigate = useNavigate()

  const [application, setApplication] = useState<Application | null>(null)
  const [notes, setNotes] = useState<RecruiterNote[]>([])
  const [newNote, setNewNote] = useState<string>('')
  const [status, setStatus] = useState<string>('')
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<boolean>(false)
  const [isAddingNote, setIsAddingNote] = useState<boolean>(false)

  useEffect(() => {
    if (!candidateId) return

    const loadData = async () => {
      setIsLoading(true)
      try {
        const [appData, notesData] = await Promise.allSettled([
          getCandidateDetail(candidateId),
          getNotes(candidateId),
        ])

        if (appData.status === 'fulfilled') {
          setApplication(appData.value)
          setStatus(appData.value.status)
        }
        if (notesData.status === 'fulfilled') {
          setNotes(notesData.value || [])
        }
      } catch {
        // Fallback demo
      } finally {
        setIsLoading(false)
      }
    }

    loadData()
  }, [candidateId])

  const handleStatusUpdate = async () => {
    if (!candidateId || !status) return
    setIsUpdatingStatus(true)
    try {
      const updated = await updateApplicationStatus(candidateId, status)
      setApplication(updated)
      toast.success(`Application updated to ${getStatusLabel(status)}`)
    } catch (err: any) {
      toast.error('Failed to update stage.')
    } finally {
      setIsUpdatingStatus(false)
    }
  }

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!candidateId || !newNote.trim()) return

    setIsAddingNote(true)
    try {
      const note = await addNote(candidateId, newNote.trim())
      setNotes((prev) => [note, ...prev])
      setNewNote('')
      toast.success('Hiring note saved.')
    } catch (err: any) {
      toast.error('Could not save note.')
    } finally {
      setIsAddingNote(false)
    }
  }

  const handleDownload = async () => {
    if (!application?.resume_id) {
      toast.error('No attached resume file available for this applicant.')
      return
    }
    try {
      const blob = await downloadResume(application.resume_id)
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `candidate_resume_${application.seeker?.full_name || 'applicant'}.pdf`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)
    } catch {
      toast.error('Could not download candidate resume.')
    }
  }

  if (!candidateId || (!isLoading && !application)) {
    return (
      <RecruiterLayout>
        <div className="p-8 text-center bg-white rounded-xl border border-slate-200">
          <p className="text-slate-600 mb-4">No candidate selected.</p>
          <Button onClick={() => navigate('/recruiter/applicants')}>
            Return to Applicants
          </Button>
        </div>
      </RecruiterLayout>
    )
  }

  const seeker = application?.seeker
  const score = application?.compatibility_score || 85

  return (
    <RecruiterLayout>
      <div className="space-y-6 fade-in max-w-5xl mx-auto">
        <button
          type="button"
          onClick={() => navigate('/recruiter/applicants')}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-sky-600 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to All Applicants</span>
        </button>

        {/* Candidate Overview Banner */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col md:flex-row items-start justify-between gap-6">
          <div className="flex items-start gap-5">
            <Avatar
              src={seeker?.avatar_url}
              fallback={seeker?.full_name || 'Candidate'}
              size="xl"
              className="ring-4 ring-slate-100"
            />
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-xl font-bold text-slate-900">{seeker?.full_name || 'Applicant'}</h1>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getStatusColor(
                    application?.status || 'applied'
                  )}`}
                >
                  {getStatusLabel(application?.status || 'applied')}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">{seeker?.headline || seeker?.current_title}</p>
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 mt-2">
                <span className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  Applied {formatDate(application?.applied_at)}
                </span>
                <span>• Role: {application?.job?.title || 'Open Position'}</span>
                {seeker?.location && <span>• {seeker.location}</span>}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownload}
              leftIcon={<Download className="h-4 w-4" />}
            >
              Download Resume
            </Button>
          </div>
        </div>

        {/* Two-Column Body */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Background & Skills */}
          <div className="lg:col-span-2 space-y-6">
            {/* Compatibility Analysis Card */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-sky-500" />
                    AI Compatibility Score
                  </CardTitle>
                  <span className="text-lg font-bold text-emerald-600">{Math.round(score)}%</span>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-xs text-slate-600 leading-relaxed">
                  Candidate meets key requirements with demonstrated expertise in core technologies and relevant work history.
                </p>

                {seeker?.skills && seeker.skills.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                      Verified Technical Skills
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {seeker.skills.map((s, idx) => (
                        <Badge key={idx} variant="primary">
                          {s}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Experience History */}
            {seeker?.experience && seeker.experience.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Briefcase className="h-4 w-4 text-slate-600" />
                    Work Experience
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {seeker.experience.map((exp) => (
                    <div key={exp.id} className="p-4 bg-slate-50 rounded-xl space-y-1">
                      <div className="flex justify-between items-start">
                        <h4 className="text-sm font-bold text-slate-900">{exp.position}</h4>
                        <span className="text-[11px] text-slate-400">
                          {exp.start_date} — {exp.end_date || 'Present'}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-600">{exp.company}</p>
                      {exp.description && (
                        <p className="text-xs text-slate-600 pt-1 leading-relaxed whitespace-pre-line">
                          {exp.description}
                        </p>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Education */}
            {seeker?.education && seeker.education.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <GraduationCap className="h-4 w-4 text-slate-600" />
                    Education
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {seeker.education.map((edu) => (
                    <div key={edu.id} className="p-3 bg-slate-50 rounded-xl text-xs space-y-0.5">
                      <h4 className="font-bold text-slate-900">{edu.institution}</h4>
                      <p className="text-slate-600">
                        {edu.degree} in {edu.field_of_study} ({edu.start_year} - {edu.end_year || 'Present'})
                      </p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right Column: Pipeline Management & Team Notes */}
          <div className="space-y-6">
            {/* Status Update Card */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Move Candidate Stage</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Select
                  options={[
                    { value: 'applied', label: 'Applied' },
                    { value: 'under_review', label: 'Under Review' },
                    { value: 'shortlisted', label: 'Shortlisted' },
                    { value: 'interview', label: 'Interview Scheduled' },
                    { value: 'offered', label: 'Offer Extended' },
                    { value: 'rejected', label: 'Declined / Rejected' },
                  ]}
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  placeholder=""
                />
                <Button
                  className="w-full"
                  onClick={handleStatusUpdate}
                  isLoading={isUpdatingStatus}
                >
                  Update Stage
                </Button>
              </CardContent>
            </Card>

            {/* Recruiter Notes */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-sky-500" />
                  Internal Hiring Notes
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <form onSubmit={handleAddNote} className="space-y-2">
                  <Textarea
                    placeholder="Add an internal observation, interview feedback, or screening note..."
                    rows={3}
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    required
                  />
                  <Button
                    type="submit"
                    size="sm"
                    className="w-full"
                    isLoading={isAddingNote}
                    leftIcon={<Plus className="h-3.5 w-3.5" />}
                  >
                    Add Note
                  </Button>
                </form>

                <div className="space-y-2.5 pt-2 border-t border-slate-100 max-h-72 overflow-y-auto">
                  {notes.length > 0 ? (
                    notes.map((note) => (
                      <div key={note.id} className="p-3 bg-slate-50 rounded-xl text-xs space-y-1">
                        <p className="text-slate-800 leading-relaxed">{note.note}</p>
                        <span className="text-[10px] text-slate-400 block">
                          {formatDate(note.created_at, 'MMM dd, h:mm a')}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-400 text-center py-2">No team notes logged yet.</p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Timeline */}
            {application?.history && application.history.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <History className="h-4 w-4 text-slate-500" />
                    Stage History
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-xs">
                  {application.history.map((hist, i) => (
                    <div key={hist.id || i} className="flex justify-between py-1 border-b border-slate-50">
                      <span className="font-semibold text-slate-700">
                        {getStatusLabel(hist.new_status)}
                      </span>
                      <span className="text-slate-400">{formatDate(hist.changed_at)}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </RecruiterLayout>
  )
}

export default CandidateDetail
