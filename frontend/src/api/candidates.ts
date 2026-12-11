import { apiClient } from './client'
import { Application, RecruiterNote } from '@/types'

export interface CandidateSearchParams {
  skills?: string[]
  location?: string
  min_experience?: number
  min_score?: number
  status?: string
  page?: number
  page_size?: number
}

export async function getJobCandidates(
  jobId: string,
  params?: { status?: string; min_score?: number; sort_by?: string }
): Promise<Application[]> {
  const result = await apiClient.get<any, any>(`/candidates/job/${jobId}`, { params })
  return Array.isArray(result) ? result : result?.items ?? []
}

export async function getCandidateDetail(applicationId: string): Promise<Application> {
  return apiClient.get(`/candidates/${applicationId}`)
}

export async function searchCandidates(
  params?: CandidateSearchParams
): Promise<Application[]> {
  const result = await apiClient.get<any, any>('/candidates/search', { params })
  return Array.isArray(result) ? result : result?.items ?? []
}

export async function updateApplicationStatus(
  applicationId: string,
  status: string,
  note?: string
): Promise<Application> {
  return apiClient.put(`/applications/${applicationId}/status`, { status, note })
}

export async function addNote(applicationId: string, note: string): Promise<RecruiterNote> {
  return apiClient.post(`/applications/${applicationId}/notes`, { note })
}

export async function getNotes(applicationId: string): Promise<RecruiterNote[]> {
  const result = await apiClient.get<any, any>(`/applications/${applicationId}/notes`)
  return Array.isArray(result) ? result : []
}
