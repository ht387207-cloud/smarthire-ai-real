import { apiClient } from './client'
import { Notification } from '@/types'

interface NotificationListResponse {
  items: Notification[]
  total: number
  unread_count: number
}

export async function getNotifications(): Promise<Notification[]> {
  // Use trailing slash to avoid 307 redirect that drops the Auth header
  const res = await apiClient.get<any, NotificationListResponse>('/notifications/')
  return res?.items ?? []
}

export async function markAsRead(id: string): Promise<{ success: boolean }> {
  return apiClient.patch(`/notifications/${id}/read`)
}

export async function markAllAsRead(): Promise<{ success: boolean }> {
  return apiClient.post('/notifications/read-all')
}

export async function deleteNotification(id: string): Promise<{ success: boolean }> {
  return apiClient.delete(`/notifications/${id}`)
}
