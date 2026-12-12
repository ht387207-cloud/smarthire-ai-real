import React, { useState, useEffect, useCallback } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { listJobs, getJob, getRecommendedJobs } from '@/api/jobs'
import { listResumes } from '@/api/resumes'
import { saveJob, unsaveJob } from '@/api/saved-jobs'
import { Job, JobFilterParams } from '@/types'
import { SeekerLayout } from '@/components/layout/SeekerLayout'
import { JobCard } from '@/components/jobs/JobCard'
import { JobFilters } from '@/components/jobs/JobFilters'
import { JobDetail } from '@/components/jobs/JobDetail'
import { Pagination } from '@/components/ui/Pagination'
import { SearchInput } from '@/components/ui/SearchInput'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Sparkles, Filter, Briefcase, ArrowLeft, Upload } from 'lucide-react'
import toast from 'react-hot-toast'

export const FindJobs: React.FC = () => {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const selectedJobId = searchParams.get('jobId')

  const [hasResume, setHasResume] = useState<boolean | null>(null)
  const [jobs, setJobs] = useState<Job[]>([])
  const [recommendedJobs, setRecommendedJobs] = useState<Job[]>([])
  const [selectedJob, setSelectedJob] = useState<Job | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [isLoadingDetail, setIsLoadingDetail] = useState<boolean>(false)
  const [totalJobs, setTotalJobs] = useState<number>(0)
  const [currentPage, setCurrentPage] = useState<number>(1)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState<boolean>(false)

  const [filters, setFilters] = useState<JobFilterParams>({
    page: 1,
    page_size: 10,
    sort_by: 'latest',
  })

  // Check if seeker has uploaded a validated resume before showing job matches
  useEffect(() => {
    const checkResumeAndRecs = async () => {
      try {
        const resumes = await listResumes()
        const valid = Array.isArray(resumes) && resumes.some((r) => r.is_validated)
        setHasResume(valid)
        if (valid) {
          const recs = await getRecommendedJobs(3)
          setRecommendedJobs(recs)
        } else {
          setIsLoading(false)
        }
      } catch {
        setHasResume(false)
        setIsLoading(false)
      }
    }
    checkResumeAndRecs()
  }, [])

  // Fetch job list only after confirming seeker has a validated resume
  const fetchJobs = useCallback(async () => {
    if (hasResume !== true) return
    setIsLoading(true)
    try {
      const response = await listJobs({
        ...filters,
        page: currentPage,
        page_size: 10,
      })
      setJobs(response.items || [])
      setTotalJobs(response.total || 0)
    } catch {
      // In case of network error, keep empty
      setJobs([])
      setTotalJobs(0)
    } finally {
      setIsLoading(false)
    }
  }, [filters, currentPage, hasResume])

  useEffect(() => {
    fetchJobs()
  }, [fetchJobs])

  // Fetch specific job detail if selectedJobId URL parameter is provided
  useEffect(() => {
    if (selectedJobId) {
      const fetchDetail = async () => {
        setIsLoadingDetail(true)
        try {
          const job = await getJob(selectedJobId)
          setSelectedJob(job)
        } catch {
          toast.error('Failed to load job details.')
          setSearchParams({})
        } finally {
          setIsLoadingDetail(false)
        }
      }
      fetchDetail()
    } else {
      setSelectedJob(null)
    }
  }, [selectedJobId, setSearchParams])

  const handleSaveToggle = async (job: Job) => {
    try {
      if (job.is_saved) {
        await unsaveJob(job.id)
        toast.success('Removed from bookmarks')
      } else {
        await saveJob(job.id)
        toast.success('Saved to bookmarks')
      }
      // Update local state
      setJobs((prev) =>
        prev.map((j) => (j.id === job.id ? { ...j, is_saved: !j.is_saved } : j))
      )
      if (selectedJob && selectedJob.id === job.id) {
        setSelectedJob({ ...selectedJob, is_saved: !selectedJob.is_saved })
      }
    } catch (err: any) {
      toast.error(err.message || 'Error updating bookmark')
    }
  }

  const handleResetFilters = () => {
    setFilters({
      page: 1,
      page_size: 10,
      sort_by: 'latest',
    })
    setCurrentPage(1)
  }

  return (
    <SeekerLayout>
      <div className="space-y-6 fade-in">
        {/* Selected Job Detail View Screen */}
        {selectedJob ? (
          <div className="space-y-6">
            <button
              type="button"
              onClick={() => setSearchParams({})}
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-blue-600 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Job Search</span>
            </button>
            <JobDetail job={selectedJob} onApplied={() => fetchJobs()} />
          </div>
        ) : hasResume === false ? (
          <div className="p-10 bg-white rounded-2xl border border-slate-200 shadow-sm">
            <EmptyState
              icon={<Upload className="h-7 w-7" />}
              title="Upload Your Resume First"
              description="Please upload and validate your resume (PDF or DOCX) in the Resume Analyzer before viewing personalized job matches and applying."
              actionLabel="Upload Resume Now"
              onAction={() => navigate('/seeker/resume-analyzer')}
            />
          </div>
        ) : (
          <>
            {/* Top Search Bar & Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">Explore Opportunities</h1>
                <p className="text-xs text-slate-500 mt-1">
                  Browse {totalJobs} active openings benchmarked against your skill profile
                </p>
              </div>

              {/* Mobile Filter Toggle */}
              <div className="flex lg:hidden items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setMobileFiltersOpen(true)}
                  leftIcon={<Filter className="h-4 w-4" />}
                >
                  Filters
                </Button>
              </div>
            </div>

            {/* Quick Top Search Bar */}
            <div className="bg-white p-3 rounded-xl border border-slate-200/80 shadow-sm">
              <SearchInput
                placeholder="Search job titles, keywords, skills, or companies..."
                value={filters.search || ''}
                onChange={(val) => {
                  setFilters((prev) => ({ ...prev, search: val }))
                  setCurrentPage(1)
                }}
              />
            </div>

            {/* AI Top Picks / Recommendations Carousel / Grid */}
            {!filters.search && recommendedJobs.length > 0 && currentPage === 1 && (
              <div className="space-y-3 p-5 rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50/60 to-indigo-50/60">
                <div className="flex items-center gap-2 text-blue-900 font-bold text-sm">
                  <Sparkles className="h-4 w-4 text-blue-600" />
                  <span>AI Recommended For Your Background</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {recommendedJobs.map((rec) => (
                    <JobCard
                      key={rec.id}
                      job={rec}
                      onSaveToggle={handleSaveToggle}
                      className="bg-white"
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Main Content Two-Column Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
              {/* Desktop Filters Sidebar */}
              <div className="hidden lg:block lg:col-span-1">
                <div className="sticky top-24">
                  <JobFilters
                    filters={filters}
                    onFilterChange={(newF) => {
                      setFilters(newF)
                      setCurrentPage(1)
                    }}
                    onReset={handleResetFilters}
                  />
                </div>
              </div>

              {/* Mobile Filter Modal */}
              <Modal
                isOpen={mobileMenuFilterOpenCheck(mobileFiltersOpen)}
                onClose={() => setMobileFiltersOpen(false)}
                title="Filter Vacancies"
              >
                <JobFilters
                  filters={filters}
                  onFilterChange={(newF) => {
                    setFilters(newF)
                    setCurrentPage(1)
                  }}
                  onReset={handleResetFilters}
                />
              </Modal>

              {/* Jobs Listing Grid (Right Column) */}
              <div className="lg:col-span-3 space-y-4">
                {isLoading ? (
                  <div className="space-y-4">
                    <SkeletonCard />
                    <SkeletonCard />
                    <SkeletonCard />
                  </div>
                ) : jobs.length > 0 ? (
                  <>
                    <div className="flex items-center justify-between text-xs text-slate-500 pb-1">
                      <span>
                        Showing {jobs.length} of {totalJobs} jobs
                      </span>
                    </div>

                    <div className="space-y-4">
                      {jobs.map((job) => (
                        <JobCard
                          key={job.id}
                          job={job}
                          onSaveToggle={handleSaveToggle}
                        />
                      ))}
                    </div>

                    <Pagination
                      currentPage={currentPage}
                      totalPages={Math.ceil(totalJobs / 10)}
                      onPageChange={(page) => setCurrentPage(page)}
                      totalItems={totalJobs}
                      pageSize={10}
                    />
                  </>
                ) : (
                  <div className="p-8 bg-white rounded-2xl border border-slate-200">
                    <EmptyState
                      icon={<Briefcase className="h-6 w-6" />}
                      title="No Positions Found"
                      description="We couldn't find any job openings matching your current filter criteria. Try adjusting keywords or clearing filters."
                      actionLabel="Clear Filters"
                      onAction={handleResetFilters}
                    />
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </SeekerLayout>
  )
}

function mobileMenuFilterOpenCheck(isOpen: boolean): boolean {
  return isOpen
}

export default FindJobs
