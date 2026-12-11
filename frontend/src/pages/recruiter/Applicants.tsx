import React, { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { getMyJobs } from '@/api/jobs'
import { getJobCandidates, updateApplicationStatus, searchCandidates } from '@/api/candidates'
import { Job, Application } from '@/types'
import { RecruiterLayout } from '@/components/layout/RecruiterLayout'
import { CandidateCard } from '@/components/candidates/CandidateCard'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { EmptyState } from '@/components/ui/EmptyState'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { Users, LayoutGrid, List, Sparkles, Filter } from 'lucide-react'
import toast from 'react-hot-toast'

export const Applicants: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialJobId = searchParams.get('jobId') || ''

  const [jobs, setJobs] = useState<Job[]>([])
  const [selectedJobId, setSelectedJobId] = useState<string>(initialJobId)
  const [candidates, setCandidates] = useState<Application[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(true)

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [minScore, setMinScore] = useState<number>(0)
  const [sortBy, setSortBy] = useState<'score' | 'date'>('score')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')

  useEffect(() => {
    const fetchJobsList = async () => {
      try {
        const res = await getMyJobs({ page: 1, page_size: 100 })
        setJobs(res.items || [])
      } catch {
        setJobs([])
      }
    }
    fetchJobsList()
  }, [])

  const fetchApplicants = async () => {
    setIsLoading(true)
    try {
      let items: Application[] = []
      if (selectedJobId) {
        const res = await getJobCandidates(selectedJobId, {
          status: statusFilter === 'all' ? undefined : statusFilter,
          min_score: minScore > 0 ? minScore : undefined,
        })
        items = res || []
      } else {
        const res = await searchCandidates({
          status: statusFilter === 'all' ? undefined : statusFilter,
          min_score: minScore > 0 ? minScore : undefined,
        })
        items = res || []
      }
      setCandidates(items)
    } catch {
      setCandidates([])
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchApplicants()
  }, [selectedJobId, statusFilter, minScore])

  const handleStatusChange = async (appId: string, newStatus: string) => {
    try {
      await updateApplicationStatus(appId, newStatus)
      setCandidates((prev) =>
        prev.map((c) => (c.id === appId ? { ...c, status: newStatus as any } : c))
      )
      toast.success(`Candidate status changed to ${newStatus}`)
    } catch (err: any) {
      toast.error('Could not update status')
    }
  }

  const sortedCandidates = [...candidates].sort((a, b) => {
    if (sortBy === 'score') {
      return (b.compatibility_score || 0) - (a.compatibility_score || 0)
    }
    return new Date(b.applied_at).getTime() - new Date(a.applied_at).getTime()
  })

  return (
    <RecruiterLayout>
      <div className="space-y-6 fade-in">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Applicant Pipeline</h1>
            <p className="text-xs text-slate-500 mt-1">
              Review and advance candidate profiles submitted to your open requisitions
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded-lg border transition-colors ${
                viewMode === 'grid'
                  ? 'bg-sky-500 text-white border-sky-500'
                  : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-lg border transition-colors ${
                viewMode === 'list'
                  ? 'bg-sky-500 text-white border-sky-500'
                  : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Filter Controls Row */}
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Job Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Target Opening</label>
            <Select
              options={jobs.map((j) => ({ value: j.id, label: j.title }))}
              value={selectedJobId}
              onChange={(e) => {
                setSelectedJobId(e.target.value)
                setSearchParams(e.target.value ? { jobId: e.target.value } : {})
              }}
              placeholder="All Active Jobs"
            />
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Pipeline Stage</label>
            <Select
              options={[
                { value: 'all', label: 'All Stages' },
                { value: 'applied', label: 'Applied (New)' },
                { value: 'under_review', label: 'Under Review' },
                { value: 'shortlisted', label: 'Shortlisted' },
                { value: 'interview', label: 'Interview Scheduled' },
                { value: 'offered', label: 'Offered' },
                { value: 'rejected', label: 'Declined' },
              ]}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              placeholder=""
            />
          </div>

          {/* Minimum ATS Compatibility Score */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Min Match Score: {minScore > 0 ? `${minScore}%` : 'Any'}
            </label>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={minScore}
              onChange={(e) => setMinScore(Number(e.target.value))}
              className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-sky-500"
            />
          </div>

          {/* Sort By */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Sort Candidates</label>
            <Select
              options={[
                { value: 'score', label: 'Highest Compatibility First' },
                { value: 'date', label: 'Most Recent Application' },
              ]}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              placeholder=""
            />
          </div>
        </div>

        {/* Candidate Feed */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : sortedCandidates.length > 0 ? (
          <div
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'
                : 'space-y-3'
            }
          >
            {sortedCandidates.map((candidate) => (
              <CandidateCard
                key={candidate.id}
                application={candidate}
                onStatusChange={handleStatusChange}
              />
            ))}
          </div>
        ) : (
          <div className="p-8 bg-white rounded-2xl border border-slate-200">
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              title="No Candidates Match Filters"
              description="No applications found for the selected requisition or filter parameters."
              actionLabel="Reset Filters"
              onAction={() => {
                setStatusFilter('all')
                setMinScore(0)
                setSelectedJobId('')
                setSearchParams({})
              }}
            />
          </div>
        )}
      </div>
    </RecruiterLayout>
  )
}

export default Applicants
