import { apiClient } from './client'
import { Resume } from '@/types'

const toArray = (data: any): any[] =>
  Array.isArray(data) ? data : data?.items ?? data?.data ?? []

export interface UploadResumeResponse {
  resume: Resume
  analysis?: any
  message?: string
}

export async function uploadResume(
  file: File,
  onUploadProgress?: (progressEvent: any) => void
): Promise<UploadResumeResponse> {
  const formData = new FormData()
  formData.append('file', file, file.name)
  // Clear default application/json header so Axios/browser sets multipart boundary automatically.
  // Use 90s timeout to allow Render free-tier cold start + PDF parsing + Gemini verification.
  return apiClient.post('/resumes/upload', formData, {
    headers: { 'Content-Type': undefined as unknown as string },
    timeout: 90000,
    onUploadProgress,
  })
}

export async function listResumes(): Promise<Resume[]> {
  const res = await apiClient.get<any, any>('/resumes/')
  return toArray(res)
}

export async function getResume(id: string): Promise<Resume> {
  return apiClient.get(`/resumes/${id}`)
}

export async function deleteResume(id: string): Promise<{ success: boolean; message?: string }> {
  return apiClient.delete(`/resumes/${id}`)
}

export async function setActiveResume(id: string): Promise<Resume> {
  // Backend uses PUT /resumes/{id}/set-active
  return apiClient.put(`/resumes/${id}/set-active`)
}

export async function downloadResume(id: string): Promise<Blob> {
  return apiClient.get(`/resumes/${id}/download`, { responseType: 'blob' })
}
