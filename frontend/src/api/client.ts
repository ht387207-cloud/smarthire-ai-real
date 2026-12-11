import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios'

// In development: Vite proxy rewrites /api → http://localhost:8000 (no env var needed).
// In production (Vercel): set VITE_API_BASE_URL to your deployed backend URL,
// e.g. https://smarthire-api.onrender.com — the frontend will call that directly.
const baseURL = import.meta.env.VITE_API_BASE_URL
  ? import.meta.env.VITE_API_BASE_URL.replace(/\/+$/, '')
  : '/api'

export const apiClient = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
})

// Track whether we are already redirecting to avoid multiple redirects
let isRedirectingToLogin = false

// Request interceptor: attach bearer token from localStorage
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('smarthire_token')
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor
apiClient.interceptors.response.use(
  // Unwrap response.data so callers get the payload directly
  (response) => response.data,
  (error: AxiosError) => {
    const status = error.response?.status

    if (status === 401) {
      const currentPath = window.location.pathname
      const publicRoutes = ['/login', '/register', '/forgot-password', '/reset-password', '/']
      const isPublicRoute = publicRoutes.includes(currentPath)

      // Only force-logout and redirect when:
      //  • We are NOT already on a public route (avoid double redirect)
      //  • We are NOT already in the middle of a redirect
      //  • The failing request is an auth-sensitive one (me / refresh),
      //    OR the token is genuinely missing / expired.
      //
      // For dashboard data endpoints (notifications, jobs, etc.) a 401
      // most likely means the request was made before the token propagated.
      // In that case we reject the promise so the caller can handle it
      // gracefully without blowing away the session.
      const url = (error.config?.url ?? '')
      const isCoreAuthEndpoint = url.includes('/auth/me') || url.includes('/auth/refresh')

      if (isCoreAuthEndpoint && !isPublicRoute && !isRedirectingToLogin) {
        isRedirectingToLogin = true
        localStorage.removeItem('smarthire_token')
        localStorage.removeItem('smarthire_user')
        window.location.href = `/login?redirect=${encodeURIComponent(currentPath)}`
      }
    }

    // Extract the most useful error message from the server response.
    // FastAPI can return detail as a string, an object, or an array of
    // validation errors — handle all cases so we never show "[object Object]".
    const responseData = error.response?.data as any
    const rawDetail = responseData?.detail
    let message: string

    if (typeof rawDetail === 'string') {
      message = rawDetail
    } else if (Array.isArray(rawDetail)) {
      // Pydantic validation errors: [{loc, msg, type}]
      message = rawDetail.map((e: any) => e?.msg ?? JSON.stringify(e)).join('; ')
    } else if (rawDetail && typeof rawDetail === 'object') {
      // Custom dict detail e.g. {message: "...", status: "..."}
      message = rawDetail.message ?? rawDetail.detail ?? JSON.stringify(rawDetail)
    } else {
      message = responseData?.message ?? error.message ?? 'An unexpected error occurred'
    }

    return Promise.reject(new Error(message))
  }
)

export default apiClient
