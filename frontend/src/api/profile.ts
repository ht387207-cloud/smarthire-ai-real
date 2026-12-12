import { apiClient } from './client'
import { JobSeekerProfile, RecruiterProfile, Company } from '@/types'

export async function getProfile(): Promise<JobSeekerProfile | RecruiterProfile> {
  return apiClient.get('/users/profile')
}

export async function updateProfile(
  data: Partial<JobSeekerProfile> | Partial<RecruiterProfile>
): Promise<JobSeekerProfile | RecruiterProfile> {
  return apiClient.put('/users/profile', data)
}

export async function uploadAvatar(file: File): Promise<{ avatar_url: string }> {
  const formData = new FormData()
  formData.append('file', file, file.name)
  return apiClient.post('/users/avatar', formData, {
    headers: { 'Content-Type': undefined as unknown as string },
  })
}

export async function getCompanyProfile(): Promise<Company> {
  return apiClient.get('/users/profile')
}

export async function updateCompanyProfile(data: Partial<Company>): Promise<Company> {
  return apiClient.put('/users/profile', data)
}

export async function deleteAccount(password: string): Promise<{ success: boolean; message?: string }> {
  return apiClient.delete('/users/account')
}

export async function exportData(): Promise<Blob> {
  return apiClient.get('/users/data-export', { responseType: 'blob' })
}
