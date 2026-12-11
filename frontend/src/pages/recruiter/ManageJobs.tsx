import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getMyJobs, publishJob, closeJob, deleteJob } from '@/api/jobs'
import { Job } from '@/types'
import { RecruiterLayout } from '@/components/layout/RecruiterLayout'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { SearchInput } from '@/components/ui/SearchInput'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { SkeletonRow } from '@/components/ui/Skeleton'
import {
  Briefcase,
  PlusCircle,
  Users,
  Eye,
  CheckCircle,
  XCircle,
  Trash2,
  Calendar,
  AlertCircle,
} from 'lucide-react'
import { formatDate, getStatusColor, getStatusLabel } from '@/lib/utils'
import toast from 'react-hot-toast'

export const ManageJobs: React.FC = () => {
  const navigate = useNavigate()
  const [jobs, setJobs] = useState<Job[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [isLoading, setIsLoading] = useState(true)

  // Confirm dialog state
  const [confirmAction, setConfirmAction] = useState<{
    type: 'close' | 'publish' | 'delete'
    jobId: string
    title: string
  } | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)

  const fetchJobs = async () => {
    setIsLoading(true)
    try {
      const response = await getMyJobs({
        status: statusFilter === 'all' ? undefined : statusFilter,
        page: 1,
        page_size: 50,
      })
      setJobs(response.items || [])
    } catch {
      // Demo fallback if backend is empty
      setJobs([])
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchJobs()
  }, [statusFilter])

  const handleActionConfirm = async () => {
    if (!confirmAction) return
    setIsProcessing(true)

    try {
      if (confirmAction.type === 'publish') {
        await publishJob(confirmAction.jobId)
        toast.success('Job published successfully!')
      } else if (confirmAction.type === 'close') {
        await closeJob(confirmAction.jobId)
        toast.success('Job requisition closed.')
      } else if (confirmAction.type === 'delete') {
        await deleteJob(confirmAction.jobId)
        toast.success('Job deleted.')
      }
      setConfirmAction(null)
      fetchJobs()
    } catch (err: any) {
      toast.error(err.message || 'Operation failed.')
    } finally {
      setIsProcessing(false)
    }
  }

  const filteredJobs = jobs.filter((j) => {
    if (search.trim()) {
      return (
        j.title.toLowerCase().includes(search.toLowerCase()) ||
        j.location.toLowerCase().includes(search.toLowerCase())
      )
    }
    return true
  })

  return (
    <RecruiterLayout>
      <div className="space-y-6 fade-in">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Manage Job Postings</h1>
            <p className="text-xs text-slate-500 mt-1">
              Monitor active requisitions, applicant volume, and publication status
            </p>
          </div>

          <Link to="/recruiter/post-job">
            <Button leftIcon={<PlusCircle className="h-4 w-4" />}>Create Vacancy</Button>
          </Link>
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="w-full sm:w-80">
            <SearchInput
              placeholder="Search by job title, location..."
              value={search}
              onChange={(val) => setSearch(val)}
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto">
            {['all', 'published', 'draft', 'closed'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-colors ${
                  statusFilter === st
                    ? 'bg-sky-500 text-white shadow-xs'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Jobs Table */}
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-4">
                <SkeletonRow />
                <SkeletonRow />
                <SkeletonRow />
              </div>
            ) : filteredJobs.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 font-semibold uppercase tracking-wider">
                    <tr>
                      <th className="px-6 py-3.5">Title & Location</th>
                      <th className="px-6 py-3.5">Status</th>
                      <th className="px-6 py-3.5">Applicants</th>
                      <th className="px-6 py-3.5">Posted Date</th>
                      <th className="px-6 py-3.5">Deadline</th>
                      <th className="px-6 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {filteredJobs.map((job) => (
                      <tr key={job.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="px-6 py-4">
                          <p className="font-bold text-slate-900 text-sm">{job.title}</p>
                          <p className="text-slate-400 mt-0.5">{job.location || 'Remote'}</p>
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-semibold border ${getStatusColor(
                              job.status
                            )}`}
                          >
                            {getStatusLabel(job.status)}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <Link
                            to={`/recruiter/applicants?jobId=${job.id}`}
                            className="inline-flex items-center gap-1.5 font-bold text-sky-600 hover:underline"
                          >
                            <Users className="h-3.5 w-3.5" />
                            <span>{job.applicant_count || 0} Candidates</span>
                          </Link>
                        </td>
                        <td className="px-6 py-4 text-slate-500">{formatDate(job.posted_at)}</td>
                        <td className="px-6 py-4 text-slate-500">
                          {job.application_deadline ? formatDate(job.application_deadline) : 'None'}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Link to={`/recruiter/applicants?jobId=${job.id}`}>
                              <Button size="sm" variant="outline">
                                View
                              </Button>
                            </Link>

                            {job.status === 'draft' && (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmAction({
                                    type: 'publish',
                                    jobId: job.id,
                                    title: job.title,
                                  })
                                }
                                className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50"
                                title="Publish Job"
                              >
                                <CheckCircle className="h-4 w-4" />
                              </button>
                            )}

                            {job.status === 'published' && (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmAction({
                                    type: 'close',
                                    jobId: job.id,
                                    title: job.title,
                                  })
                                }
                                className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50"
                                title="Close Requisition"
                              >
                                <XCircle className="h-4 w-4" />
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                setConfirmAction({
                                  type: 'delete',
                                  jobId: job.id,
                                  title: job.title,
                                })
                              }
                              className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                              title="Delete Requisition"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-10 text-center">
                <EmptyState
                  icon={<Briefcase className="h-6 w-6" />}
                  title="No Job Postings Found"
                  description="You have not published any job openings matching the current filter."
                  actionLabel="Post New Job"
                  onAction={() => navigate('/recruiter/post-job')}
                />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Confirmation Modal */}
        {confirmAction && (
          <ConfirmDialog
            isOpen={Boolean(confirmAction)}
            onClose={() => setConfirmAction(null)}
            onConfirm={handleActionConfirm}
            title={
              confirmAction.type === 'delete'
                ? 'Delete Requisition?'
                : confirmAction.type === 'close'
                ? 'Close Requisition?'
                : 'Publish Requisition?'
            }
            message={`Are you sure you want to ${confirmAction.type} "${confirmAction.title}"?`}
            confirmText={
              confirmAction.type === 'delete'
                ? 'Delete'
                : confirmAction.type === 'close'
                ? 'Close Role'
                : 'Publish Now'
            }
            variant={confirmAction.type === 'delete' ? 'danger' : 'primary'}
            isLoading={isProcessing}
          />
        )}
      </div>
    </RecruiterLayout>
  )
}

export default ManageJobs
