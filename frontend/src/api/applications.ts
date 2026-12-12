import { apiClient } from './client'
import { Application } from '@/types'

export async function applyForJob(
  jobId: string,
  payload: { resume_id?: string; cover_letter?: string }
): Promise<Application> {
  return apiClient.post('/applications/', {
    job_id: jobId,
    resume_id: payload.resume_id,
    cover_letter: payload.cover_letter,
  })
}

export async function getMyApplications(params?: {
  status?: string
  page?: number
  page_size?: number
}): Promise<Application[]> {
  // Backend returns a plain array from GET /applications/
  const result = await apiClient.get<any, any>('/applications/', { params })
  // Handle both array and paginated-wrapper responses gracefully
  if (Array.isArray(result)) return result
  if (result?.items) return result.items
  return []
}

export async function getApplication(id: string): Promise<Application> {
  return apiClient.get(`/applications/${id}`)
}

export async function withdrawApplication(id: string): Promise<{ success: boolean; message?: string }> {
  return apiClient.put(`/applications/${id}/withdraw`)
}
