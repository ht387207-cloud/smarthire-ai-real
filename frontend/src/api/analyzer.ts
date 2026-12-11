import { apiClient } from './client'
import { ResumeAnalysis } from '@/types'

const toArray = (data: any): any[] =>
  Array.isArray(data) ? data : data?.items ?? data?.data ?? []

export interface AnalyzePayload {
  resume_id: string
  job_id?: string
  job_description?: string
}

export async function analyzeResume(payload: AnalyzePayload): Promise<ResumeAnalysis> {
  return apiClient.post('/analyzer/analyze', payload)
}

export async function getAnalysisHistory(): Promise<ResumeAnalysis[]> {
  const res = await apiClient.get<any, any>('/analyzer/history')
  return toArray(res)
}

export async function getAnalysis(id: string): Promise<ResumeAnalysis> {
  return apiClient.get(`/analyzer/analyses/${id}`)
}
