import { apiClient } from './client'
import { Job, JobFilterParams, PaginatedResponse } from '@/types'

const toArray = (data: any): any[] =>
  Array.isArray(data) ? data : data?.items ?? data?.data ?? []

/** Map frontend filter param names to the backend's expected query param names. */
function buildJobQueryParams(params?: JobFilterParams): Record<string, any> {
  if (!params) return {}
  const {
    search,
    skills,
    min_salary,
    max_salary,
    sort_by,
    ...rest
  } = params
  const mapped: Record<string, any> = { ...rest }
  // Backend uses "title" for keyword search, not "search"
  if (search !== undefined && search !== '') mapped.title = search
  // Backend expects comma-separated string for skills, not array
  if (skills && skills.length > 0) mapped.skills = skills.join(',')
  // Backend uses salary_min / salary_max
  if (min_salary !== undefined) mapped.salary_min = min_salary
  if (max_salary !== undefined) mapped.salary_max = max_salary
  // Normalise sort aliases: backend accepts recent|latest|best_match|match|salary|deadline
  if (sort_by) mapped.sort_by = sort_by
  return mapped
}

export async function listJobs(params?: JobFilterParams): Promise<PaginatedResponse<Job>> {
  const res = await apiClient.get<any, any>('/jobs/', { params: buildJobQueryParams(params) })
  if (res?.items !== undefined) return res
  return { items: toArray(res), total: toArray(res).length, page: 1, page_size: 10, total_pages: 1 }
}

export async function getJob(id: string): Promise<Job> {
  return apiClient.get(`/jobs/${id}`)
}

export async function getRecommendedJobs(limit: number = 6): Promise<Job[]> {
  const res = await apiClient.get<any, any>('/jobs/recommended', { params: { limit } })
  return toArray(res)
}

export async function createJob(data: Partial<Job>): Promise<Job> {
  return apiClient.post('/jobs/', data)
}

export async function updateJob(id: string, data: Partial<Job>): Promise<Job> {
  return apiClient.put(`/jobs/${id}`, data)
}

export async function deleteJob(id: string): Promise<{ success: boolean; message?: string }> {
  return apiClient.delete(`/jobs/${id}`)
}

export async function publishJob(id: string): Promise<Job> {
  return apiClient.post(`/jobs/${id}/publish`)
}

export async function closeJob(id: string): Promise<Job> {
  return apiClient.post(`/jobs/${id}/close`)
}

export async function getMyJobs(params?: {
  status?: string
  page?: number
  page_size?: number
}): Promise<PaginatedResponse<Job>> {
  const res = await apiClient.get<any, any>('/jobs/my-jobs', { params })
  if (res?.items !== undefined) return res
  return { items: toArray(res), total: toArray(res).length, page: 1, page_size: 10, total_pages: 1 }
}
