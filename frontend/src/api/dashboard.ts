import { apiClient } from './client'
import {
  SeekerDashboardStats,
  RecruiterDashboardStats,
  ApplicationsChartData,
  ScoreHistoryChartData,
  StatusDistributionChartData,
  ApplicantsPerJobChartData,
  MatchScoreDistributionData,
} from '@/types'

export interface SeekerChartsResponse {
  applications_over_time: ApplicationsChartData[]
  score_history: ScoreHistoryChartData[]
  status_distribution: StatusDistributionChartData[]
}

export interface RecruiterChartsResponse {
  applicants_per_job: ApplicantsPerJobChartData[]
  status_distribution: StatusDistributionChartData[]
  match_score_distribution: MatchScoreDistributionData[]
}

// Color palette used when converting dict keys → chart data
const STATUS_COLORS: Record<string, string> = {
  Applied:             '#3B82F6',
  'Under Review':      '#F59E0B',
  Shortlisted:         '#10B981',
  'Interview Scheduled': '#8B5CF6',
  Offered:             '#06B6D4',
  Hired:               '#059669',
  Rejected:            '#EF4444',
  Withdrawn:           '#64748B',
}
const FALLBACK_COLORS = ['#3B82F6','#10B981','#F59E0B','#8B5CF6','#EF4444','#06B6D4','#64748B']

/**
 * Converts a backend status-distribution dict like {"Applied":3,"Rejected":1}
 * into the StatusDistributionChartData[] array the chart components expect.
 */
function dictToStatusArray(raw: any): StatusDistributionChartData[] {
  if (Array.isArray(raw)) {
    // Already the right shape — just make sure each item has required fields
    return raw.map((item: any, i: number) => ({
      name:  item.name  ?? item.label ?? item.status ?? `Status ${i}`,
      value: Number(item.value ?? item.count ?? 0),
      color: item.color ?? STATUS_COLORS[item.name] ?? FALLBACK_COLORS[i % FALLBACK_COLORS.length],
    }))
  }
  if (raw && typeof raw === 'object') {
    // Convert {Applied: 3, Rejected: 1} → [{name,value,color}]
    return Object.entries(raw).map(([name, value], i) => ({
      name,
      value: Number(value),
      color: STATUS_COLORS[name] ?? FALLBACK_COLORS[i % FALLBACK_COLORS.length],
    }))
  }
  console.warn('[dashboard] Unexpected status_distribution shape:', raw)
  return []
}

/**
 * Converts backend applications_over_time [{date, count}]
 * to frontend ApplicationsChartData [{date, applications}].
 */
function normalizeTimeline(raw: any[]): ApplicationsChartData[] {
  if (!Array.isArray(raw)) return []
  return raw.map((item: any) => ({
    date:         item.date ?? item.month ?? '',
    // Backend uses "count"; frontend chart uses "applications"
    applications: Number(item.applications ?? item.count ?? 0),
  }))
}

/**
 * Converts backend pipeline_distribution dict → ApplicantsPerJobChartData[].
 * Used for the recruiter "Applicants per Job" chart.
 */
function dictToApplicantsPerJob(raw: any): ApplicantsPerJobChartData[] {
  if (Array.isArray(raw)) return raw
  if (raw && typeof raw === 'object') {
    return Object.entries(raw).map(([title, count]) => ({
      title,
      applicants: Number(count),
      shortlisted: 0,
    }))
  }
  return []
}

// ─── Public API functions ────────────────────────────────────────────────────

export async function getSeekerDashboard(): Promise<SeekerDashboardStats> {
  const raw: any = await apiClient.get('/dashboard/seeker')
  // Normalise field names: backend uses profile_completion_pct, latest_resume_score, etc.
  return {
    profile_completion:   raw?.profile_completion_pct  ?? raw?.profile_completion  ?? 0,
    latest_ats_score:     raw?.latest_resume_score      ?? raw?.latest_ats_score,
    recommended_jobs_count: raw?.recommended_jobs_count ?? 0,
    total_applications:   raw?.total_applications       ?? 0,
    shortlisted_count:    raw?.shortlisted_candidates   ?? raw?.shortlisted_count   ?? 0,
    interviews_count:     raw?.interviews_scheduled     ?? raw?.interviews_count    ?? 0,
    active_resume:        raw?.active_resume,
  }
}

export async function getRecruiterDashboard(): Promise<RecruiterDashboardStats> {
  const raw: any = await apiClient.get('/dashboard/recruiter')
  return {
    total_jobs:       raw?.total_jobs        ?? 0,
    active_jobs:      raw?.active_jobs       ?? 0,
    total_applicants: raw?.total_applications ?? raw?.total_applicants ?? 0,
    new_applications: raw?.new_applications  ?? 0,
    shortlisted_count: raw?.shortlisted_candidates ?? raw?.shortlisted_count ?? 0,
    rejected_count:   raw?.rejected_count    ?? 0,
  }
}

export async function getSeekerCharts(): Promise<SeekerChartsResponse> {
  const raw: any = await apiClient.get('/dashboard/seeker/charts')
  return {
    applications_over_time: normalizeTimeline(raw?.applications_over_time),
    score_history:          Array.isArray(raw?.score_history) ? raw.score_history : [],
    status_distribution:    dictToStatusArray(raw?.status_distribution),
  }
}

export async function getRecruiterCharts(): Promise<RecruiterChartsResponse> {
  const raw: any = await apiClient.get('/dashboard/recruiter/charts')
  // Backend sends pipeline_distribution (dict) — map to status_distribution array
  const statusRaw = raw?.pipeline_distribution ?? raw?.status_distribution ?? raw?.job_status_distribution
  return {
    // applicants_per_job: try array, then fall back to pipeline dict
    applicants_per_job:      dictToApplicantsPerJob(raw?.applicants_per_job ?? raw?.pipeline_distribution),
    status_distribution:     dictToStatusArray(statusRaw),
    match_score_distribution: Array.isArray(raw?.match_score_distribution) ? raw.match_score_distribution : [],
  }
}
