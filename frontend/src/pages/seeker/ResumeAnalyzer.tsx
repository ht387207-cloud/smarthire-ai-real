import React, { useState, useEffect } from 'react'
import { listResumes } from '@/api/resumes'
import { getSavedJobs } from '@/api/saved-jobs'
import { analyzeResume, getAnalysisHistory } from '@/api/analyzer'
import { Resume, SavedJob, ResumeAnalysis } from '@/types'
import { SeekerLayout } from '@/components/layout/SeekerLayout'
import { ResumeUpload } from '@/components/resume/ResumeUpload'
import { ScoreBreakdown } from '@/components/resume/ScoreBreakdown'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import {
  Sparkles,
  FileSearch,
  Upload,
  History,
  Info,
  Clock,
  ArrowRight,
  CheckCircle,
} from 'lucide-react'
import { formatDate } from '@/lib/utils'
import toast from 'react-hot-toast'

export const ResumeAnalyzer: React.FC = () => {
  const [resumes, setResumes] = useState<Resume[]>([])
  const [savedJobs, setSavedJobs] = useState<SavedJob[]>([])
  const [history, setHistory] = useState<ResumeAnalysis[]>([])

  const [selectedResumeId, setSelectedResumeId] = useState<string>('')
  const [targetType, setTargetType] = useState<'saved' | 'custom'>('custom')
  const [selectedJobId, setSelectedJobId] = useState<string>('')
  const [customJobDescription, setCustomJobDescription] = useState<string>('')

  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false)
  const [currentAnalysis, setCurrentAnalysis] = useState<ResumeAnalysis | null>(null)
  const [showUploader, setShowUploader] = useState<boolean>(false)

  // Fetch resumes, saved jobs, and analysis history on mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [resList, jobsList, histList] = await Promise.allSettled([
          listResumes(),
          getSavedJobs(),
          getAnalysisHistory(),
        ])

        if (resList.status === 'fulfilled') {
          const resumeArr = Array.isArray(resList.value) ? resList.value : []
          setResumes(resumeArr)
          const active = resumeArr.find((r) => r.is_active)
          if (active) setSelectedResumeId(active.id)
          else if (resumeArr.length > 0) setSelectedResumeId(resumeArr[0].id)
          else setShowUploader(true)
        }

        if (jobsList.status === 'fulfilled') setSavedJobs(Array.isArray(jobsList.value) ? jobsList.value : [])
        if (histList.status === 'fulfilled') {
          const histArr = Array.isArray(histList.value) ? histList.value : []
          setHistory(histArr)
          if (histArr.length > 0 && !currentAnalysis) {
            setCurrentAnalysis(histArr[0])
          }
        }
      } catch {
        // Handle gracefully
      }
    }
    fetchData()
  }, [])

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedResumeId) {
      toast.error('Please select or upload a resume to analyze.')
      return
    }

    if (targetType === 'saved' && !selectedJobId) {
      toast.error('Please choose a saved job from your list.')
      return
    }

    if (targetType === 'custom' && !customJobDescription.trim()) {
      toast.error('Please paste a target job description or requirements.')
      return
    }

    setIsAnalyzing(true)
    try {
      const result = await analyzeResume({
        resume_id: selectedResumeId,
        job_id: targetType === 'saved' ? selectedJobId : undefined,
        job_description: targetType === 'custom' ? customJobDescription.trim() : undefined,
      })

      setCurrentAnalysis(result)
      setHistory((prev) => [result, ...prev])
      toast.success('ATS analysis completed successfully!')

      // Scroll smoothly to score breakdown
      const element = document.getElementById('analysis-results')
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' })
      }
    } catch (err: any) {
      toast.error(err.message || 'ATS analysis failed. Please verify resume text.')
    } finally {
      setIsAnalyzing(false)
    }
  }

  return (
    <SeekerLayout>
      <div className="space-y-8 fade-in">
        {/* Header */}
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-600 mb-1">
            <Sparkles className="h-4 w-4" />
            <span>AI Resume Optimization Engine</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            ATS Resume Analyzer
          </h1>
          <p className="text-sm text-slate-500 mt-1 max-w-2xl">
            Simulate how enterprise Applicant Tracking Systems parse and rank your resume against real job specifications.
          </p>
        </div>

        {/* Configuration Setup Form */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="text-base flex items-center gap-2">
                  <FileSearch className="h-4 w-4 text-blue-600" />
                  Analyze New Job Match
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAnalyze} className="space-y-6">
                  {/* Step 1: Resume Selection */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                        Step 1: Choose Your Resume
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowUploader(!showUploader)}
                        className="text-xs font-semibold text-blue-600 hover:text-blue-800"
                      >
                        {showUploader ? 'Select Existing Resume' : '+ Upload New File'}
                      </button>
                    </div>

                    {showUploader ? (
                      <ResumeUpload
                        onSuccess={(res) => {
                          setResumes((prev) => [res.resume, ...prev])
                          setSelectedResumeId(res.resume.id)
                          setShowUploader(false)
                          toast.success('Resume added to your profile!')
                        }}
                      />
                    ) : resumes.length > 0 ? (
                      <Select
                        options={resumes.map((r) => ({
                          value: r.id,
                          label: `${r.original_filename} (${formatDate(r.uploaded_at)}) ${
                            r.is_active ? '— Active Default' : ''
                          }`,
                        }))}
                        value={selectedResumeId}
                        onChange={(e) => setSelectedResumeId(e.target.value)}
                        placeholder="Select a resume"
                        required
                      />
                    ) : (
                      <div className="p-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-center">
                        <p className="text-xs text-slate-500 mb-2">You haven't uploaded a resume yet.</p>
                        <Button size="sm" type="button" onClick={() => setShowUploader(true)}>
                          Upload Resume Now
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Step 2: Target Position */}
                  <div className="space-y-3 pt-4 border-t border-slate-100">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
                      Step 2: Target Job Description
                    </label>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setTargetType('custom')}
                        className={`flex-1 py-2 px-3 text-xs font-medium rounded-lg border transition-colors ${
                          targetType === 'custom'
                            ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        Paste Job Description
                      </button>
                      <button
                        type="button"
                        onClick={() => setTargetType('saved')}
                        className={`flex-1 py-2 px-3 text-xs font-medium rounded-lg border transition-colors ${
                          targetType === 'saved'
                            ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        Choose From Saved Jobs ({savedJobs.length})
                      </button>
                    </div>

                    {targetType === 'custom' ? (
                      <Textarea
                        placeholder="Paste the target job description, requirements, and required tech stack here (e.g., from LinkedIn or job board)..."
                        rows={6}
                        value={customJobDescription}
                        onChange={(e) => setCustomJobDescription(e.target.value)}
                        helperText="Provide at least 50 words of role requirements for optimal keyword and skill matching."
                        required
                      />
                    ) : savedJobs.length > 0 ? (
                      <Select
                        options={savedJobs.map((s) => ({
                          value: s.job.id,
                          label: `${s.job.title} — ${s.job.company_name}`,
                        }))}
                        value={selectedJobId}
                        onChange={(e) => setSelectedJobId(e.target.value)}
                        placeholder="Select a bookmarked job"
                        required
                      />
                    ) : (
                      <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-500">
                        No saved jobs yet. Switch to "Paste Job Description" or bookmark jobs in Find Jobs.
                      </div>
                    )}
                  </div>

                  {/* Step 3: Action Button */}
                  <div className="pt-2">
                    <Button
                      type="submit"
                      size="lg"
                      className="w-full h-11"
                      isLoading={isAnalyzing}
                      leftIcon={<Sparkles className="h-4 w-4" />}
                    >
                      {isAnalyzing ? 'Simulating ATS Parse & Comparison...' : 'Analyze ATS Compatibility'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Analysis History Sidebar */}
          <div className="space-y-6">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <History className="h-4 w-4 text-slate-500" />
                  Recent Analyses
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {history.length > 0 ? (
                  history.slice(0, 5).map((item, idx) => (
                    <button
                      key={item.id || idx}
                      type="button"
                      onClick={() => setCurrentAnalysis(item)}
                      className={`w-full text-left p-3 rounded-xl border transition-all ${
                        currentAnalysis?.id === item.id
                          ? 'border-blue-400 bg-blue-50/40 shadow-xs'
                          : 'border-slate-100 hover:border-slate-200 hover:bg-slate-50/50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800 truncate max-w-[150px]">
                          {item.job_title || 'General ATS Evaluation'}
                        </span>
                        <Badge
                          variant={item.total_score >= 80 ? 'success' : item.total_score >= 60 ? 'warning' : 'danger'}
                          size="sm"
                        >
                          {item.total_score}%
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-1">
                        <Clock className="h-3 w-3" />
                        <span>{formatDate(item.created_at)}</span>
                      </div>
                    </button>
                  ))
                ) : (
                  <p className="text-xs text-slate-400 text-center py-4">No previous analyses yet.</p>
                )}
              </CardContent>
            </Card>

            {/* Disclaimer Alert */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex items-start gap-3 text-xs text-slate-500 leading-relaxed">
              <Info className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
              <span>
                <strong>Heuristic Disclaimer:</strong> ATS scoring is an algorithmic estimation based on standard keyword distribution, syntactic tokenization, and section headers. Final recruiter selection involves subjective portfolio review.
              </span>
            </div>
          </div>
        </div>

        {/* Results Section */}
        {currentAnalysis && (
          <div id="analysis-results" className="pt-6 border-t border-slate-200 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">Analysis Breakdown & Findings</h2>
              <span className="text-xs text-slate-400">Generated {formatDate(currentAnalysis.created_at)}</span>
            </div>

            <ScoreBreakdown analysis={currentAnalysis} />
          </div>
        )}
      </div>
    </SeekerLayout>
  )
}

export default ResumeAnalyzer
