import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getSavedJobs, unsaveJob } from '@/api/saved-jobs'
import { SavedJob } from '@/types'
import { SeekerLayout } from '@/components/layout/SeekerLayout'
import { JobCard } from '@/components/jobs/JobCard'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { Bookmark, Search } from 'lucide-react'
import toast from 'react-hot-toast'

export const SavedJobs: React.FC = () => {
  const [savedJobs, setSavedJobs] = useState<SavedJob[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const navigate = useNavigate()

  const fetchSaved = async () => {
    setIsLoading(true)
    try {
      const data = await getSavedJobs()
      setSavedJobs(data || [])
    } catch {
      setSavedJobs([])
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchSaved()
  }, [])

  const handleRemove = async (saved: SavedJob) => {
    try {
      await unsaveJob(saved.job.id)
      setSavedJobs((prev) => prev.filter((s) => s.id !== saved.id))
      toast.success('Removed from bookmarks')
    } catch (err: any) {
      toast.error(err.message || 'Error removing saved job')
    }
  }

  return (
    <SeekerLayout>
      <div className="space-y-6 fade-in">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Bookmarked Roles</h1>
            <p className="text-xs text-slate-500 mt-1">
              Keep track of job openings you plan to review or apply to later
            </p>
          </div>
          <Link to="/seeker/find-jobs">
            <Button size="sm" leftIcon={<Search className="h-4 w-4" />}>
              Find More Jobs
            </Button>
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : savedJobs.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {savedJobs.map((saved) => (
              <JobCard
                key={saved.id}
                job={{ ...saved.job, is_saved: true }}
                onSaveToggle={() => handleRemove(saved)}
                onApply={(job) => navigate(`/seeker/find-jobs?jobId=${job.id}`)}
              />
            ))}
          </div>
        ) : (
          <div className="p-8 bg-white rounded-2xl border border-slate-200">
            <EmptyState
              icon={<Bookmark className="h-6 w-6" />}
              title="No Saved Jobs Yet"
              description="Save interesting positions from your job feed to compare requirements and apply on your own schedule."
              actionLabel="Browse Available Jobs"
              onAction={() => navigate('/seeker/find-jobs')}
            />
          </div>
        )}
      </div>
    </SeekerLayout>
  )
}

export default SavedJobs
