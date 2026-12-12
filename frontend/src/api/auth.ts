import { apiClient } from './client'
import { User } from '@/types'

export interface LoginResponse {
  access_token: string
  token_type: string
  user: User
}

export interface SendOTPResponse {
  message: string
  delivery: 'email' | 'preview'
  dev_otp?: string | null
}

export interface RegisterPayload {
  email: string
  password: string
  role: 'job_seeker' | 'recruiter'
  full_name: string
  otp: string
  company_name?: string
}

export async function login(email: string, password: string): Promise<LoginResponse> {
  return apiClient.post('/auth/login', { email, password })
}

export async function sendOtp(email: string): Promise<SendOTPResponse> {
  return apiClient.post('/auth/send-otp', { email })
}

export async function register(data: RegisterPayload): Promise<LoginResponse> {
  return apiClient.post('/auth/register', data)
}

export async function getMe(): Promise<User> {
  return apiClient.get('/auth/me')
}

export async function forgotPassword(email: string): Promise<{ message: string }> {
  return apiClient.post('/auth/forgot-password', { email })
}

export async function resetPassword(token: string, password: string): Promise<{ message: string }> {
  return apiClient.post('/auth/reset-password', { token, password })
}

export async function refreshToken(): Promise<{ access_token: string }> {
  return apiClient.post('/auth/refresh')
}

export async function logout(): Promise<{ message: string }> {
  return apiClient.post('/auth/logout')
}
