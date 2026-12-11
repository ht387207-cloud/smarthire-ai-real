import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { getMyApplications, withdrawApplication } from '@/api/applications'
import { Application } from '@/types'
import { SeekerLayout } from '@/components/layout/SeekerLayout'
import { Tabs } from '@/components/ui/Tabs'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { SkeletonCard } from '@/components/ui/Skeleton'
import {
  Briefcase,
  Building2,
  Calendar,
  Sparkles,
  ChevronDown,
  ChevronUp,
  XCircle,
  ExternalLink,
  History,
  CheckCircle2,
} from 'lucide-react'
import { formatDate, getStatusColor, getStatusLabel } from '@/lib/utils'
import toast from 'react-hot-toast'

export const MyApplications: React.FC = () => {
  const [applications, setApplications] = useState<Application[]>([])
  const [activeTab, setActiveTab] = useState<string>('all')
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [expandedAppId, setExpandedAppId] = useState<string | null>(null)

  // Withdraw state
  const [withdrawingId, setWithdrawingId] = useState<string | null>(null)
  const [isConfirmOpen, setIsConfirmOpen] = useState<boolean>(false)
  const [isWithdrawing, setIsWithdrawing] = useState<boolean>(false)

  const fetchApplications = async () => {
    setIsLoading(true)
    try {
      const response = await getMyApplications({
        status: activeTab === 'all' ? undefined : activeTab,
        page: 1,
        page_size: 50,
      })
      setApplications(Array.isArray(response) ? response : (response as any).items || [])
    } catch {
      setApplications([])
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchApplications()
  }, [activeTab])

  const handleWithdrawConfirm = async () => {
    if (!withdrawingId) return
    setIsWithdrawing(true)
    try {
      await withdrawApplication(withdrawingId)
      toast.success('Application successfully withdrawn.')
      setIsConfirmOpen(false)
      setWithdrawingId(null)
      fetchApplications()
    } catch (err: any) {
      toast.error(err.message || 'Failed to withdraw application.')
    } finally {
      setIsWithdrawing(false)
    }
  }

  const tabs = [
    { id: 'all', label: 'All' },
    { id: 'applied', label: 'Applied' },
    { id: 'under_review', label: 'Under Review' },
    { id: 'shortlisted', label: 'Shortlisted' },
    { id: 'interview', label: 'Interview' },
    { id: 'offered', label: 'Offered' },
    { id: 'rejected', label: 'Declined' },
    { id: 'withdrawn', label: 'Withdrawn' },
  ]

  return (
    <SeekerLayout>
      <div className="space-y-6 fade-in">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Applications</h1>
            <p className="text-xs text-slate-500 mt-1">
              Track the progress, status changes, and interview stages of your submitted roles
            </p>
          </div>
          <Link to="/seeker/find-jobs">
            <Button size="sm">Explore More Roles</Button>
          </Link>
        </div>

        {/* Status Filter Tabs */}
        <div className="bg-white p-2 rounded-xl border border-slate-200/80 shadow-xs">
          <Tabs tabs={tabs} activeTab={activeTab} onChange={(id) => setActiveTab(id)} variant="segmented" />
        </div>

        {/* Application Cards List */}
        {isLoading ? (
          <div className="space-y-4">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : applications.length > 0 ? (
          <div className="space-y-4">
            {applications.map((app) => {
              const isExpanded = expandedAppId === app.id
              const job = app.job

              return (
                <Card key={app.id} className="hover:border-slate-300 transition-all">
                  <CardContent className="p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="flex items-start gap-4">
                        <div className="h-12 w-12 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center font-bold text-lg shrink-0">
                          {job?.company_name ? job.company_name.charAt(0).toUpperCase() : <Building2 className="h-6 w-6" />}
                        </div>
                        <div>
                          <h3 className="text-base font-bold text-slate-900">
                            {job?.title || 'Position Applied'}
                          </h3>
                          <p className="text-xs font-semibold text-slate-600 mt-0.5">
                            {job?.company_name || 'Hiring Organization'}
                          </p>

                          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 mt-2">
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3.5 w-3.5" />
                              Applied {formatDate(app.applied_at)}
                            </span>
                            {job?.location && <span>• {job.location}</span>}
                          </div>
                        </div>
                      </div>

                      {/* Right side: Status and score badge */}
                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2">
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${getStatusColor(
                            app.status
                          )}`}
                        >
                          {getStatusLabel(app.status)}
                        </span>

                        {app.compatibility_score !== undefined && (
                          <div className="flex items-center gap-1 text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-lg border border-blue-100">
                            <Sparkles className="h-3 w-3" />
                            <span>{Math.round(app.compatibility_score)}% Match</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Cover letter summary preview if provided */}
                    {app.cover_letter && (
                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-600">
                        <strong className="text-slate-800 block mb-1">Attached Note:</strong>
                        <p className="line-clamp-2 italic">"{app.cover_letter}"</p>
                      </div>
                    )}

                    {/* Timeline and History Expandable Toggle */}
                    {app.history && app.history.length > 0 && (
                      <div>
                        <button
                          type="button"
                          onClick={() => setExpandedAppId(isExpanded ? null : app.id)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-800"
                        >
                          <History className="h-3.5 w-3.5" />
                          <span>{isExpanded ? 'Hide Status History' : 'View Status History'}</span>
                          {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                        </button>

                        {isExpanded && (
                          <div className="mt-3 pl-4 border-l-2 border-blue-200 space-y-3 pt-1">
                            {app.history.map((hist, i) => (
                              <div key={hist.id || i} className="text-xs space-y-0.5">
                                <div className="flex items-center gap-2">
                                  <span className="font-semibold text-slate-800">
                                    Changed to {getStatusLabel(hist.new_status)}
                                  </span>
                                  <span className="text-slate-400 text-[10px]">
                                    {formatDate(hist.changed_at)}
                                  </span>
                                </div>
                                {hist.note && <p className="text-slate-500 italic">"{hist.note}"</p>}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Bottom Actions Bar */}
                    <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                      <div>
                        {job?.id && (
                          <Link
                            to={`/seeker/find-jobs?jobId=${job.id}`}
                            className="inline-flex items-center gap-1 text-slate-500 hover:text-blue-600 font-medium"
                          >
                            <span>View Job Description</span>
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        )}
                      </div>

                      <div>
                        {app.status !== 'withdrawn' && app.status !== 'rejected' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                            onClick={() => {
                              setWithdrawingId(app.id)
                              setIsConfirmOpen(true)
                            }}
                          >
                            Withdraw Application
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        ) : (
          <div className="p-8 bg-white rounded-2xl border border-slate-200">
            <EmptyState
              icon={<Briefcase className="h-6 w-6" />}
              title="No Applications in this Category"
              description="Explore job openings matching your profile and apply with a single click."
              actionLabel="Find Openings"
              onAction={() => (window.location.href = '/seeker/find-jobs')}
            />
          </div>
        )}

        {/* Withdraw Confirmation Dialog */}
        <ConfirmDialog
          isOpen={isConfirmOpen}
          onClose={() => setIsConfirmOpen(false)}
          onConfirm={handleWithdrawConfirm}
          title="Withdraw Application?"
          message="Are you sure you want to withdraw this application? The hiring team will be notified and your submission will be archived."
          confirmText="Yes, Withdraw"
          variant="danger"
          isLoading={isWithdrawing}
        />
      </div>
    </SeekerLayout>
  )
}

export default MyApplications
