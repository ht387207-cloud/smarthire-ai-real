import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { Spinner } from '@/components/ui/Spinner'

interface ProtectedRouteProps {
  children: React.ReactNode
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { isAuthenticated, isLoading, token } = useAuth()
  const location = useLocation()

  // Only show loading spinner on initial auth check (no token yet resolved).
  // If a token exists in localStorage we optimistically let the user through
  // while the /me request is in-flight — avoids the login→dashboard→login flash.
  const hasStoredToken = Boolean(token || localStorage.getItem('smarthire_token'))

  if (isLoading && !hasStoredToken) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 gap-4">
        <Spinner size="lg" variant="primary" />
        <p className="text-sm font-medium text-slate-500 animate-pulse">Authenticating your session...</p>
      </div>
    )
  }

  if (!isAuthenticated && !hasStoredToken) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />
  }

  return <>{children}</>
}

export default ProtectedRoute
