import { apiClient } from './client'
import { SavedJob } from '@/types'

const toArray = (data: any): any[] =>
  Array.isArray(data) ? data : data?.items ?? data?.data ?? []

export async function getSavedJobs(): Promise<SavedJob[]> {
  const res = await apiClient.get<any, any>('/saved-jobs/')
  return toArray(res)
}

export async function saveJob(jobId: string): Promise<SavedJob> {
  return apiClient.post(`/saved-jobs/${jobId}`)
}

export async function unsaveJob(jobId: string): Promise<{ success: boolean; message?: string }> {
  return apiClient.delete(`/saved-jobs/${jobId}`)
}
