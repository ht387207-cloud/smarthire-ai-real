import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { User } from '@/types'
import * as authApi from '@/api/auth'
import toast from 'react-hot-toast'

interface AuthContextType {
  user: User | null
  token: string | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<User>
  register: (data: authApi.RegisterPayload) => Promise<User>
  logout: () => void
  updateUser: (updatedUser: User) => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('smarthire_user')
    if (saved) {
      try {
        return JSON.parse(saved)
      } catch {
        return null
      }
    }
    return null
  })

  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem('smarthire_token')
  })

  const [isLoading, setIsLoading] = useState<boolean>(true)

  // Fetch /auth/me on mount if token exists
  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('smarthire_token')
      if (storedToken) {
        try {
          const currentUser = await authApi.getMe()
          setUser(currentUser)
          localStorage.setItem('smarthire_user', JSON.stringify(currentUser))
        } catch {
          // If token invalid, remove it
          localStorage.removeItem('smarthire_token')
          localStorage.removeItem('smarthire_user')
          setToken(null)
          setUser(null)
        }
      }
      setIsLoading(false)
    }

    initAuth()
  }, [])

  const login = async (email: string, password: string): Promise<User> => {
    try {
      const response = await authApi.login(email, password)
      // Set token and user atomically before returning so guards see them immediately
      localStorage.setItem('smarthire_token', response.access_token)
      localStorage.setItem('smarthire_user', JSON.stringify(response.user))
      setToken(response.access_token)
      setUser(response.user)
      toast.success(`Welcome back, ${response.user.full_name || 'User'}!`)
      return response.user
    } catch (err: any) {
      toast.error(err.message || 'Login failed. Please check your credentials.')
      throw err
    }
  }

  const register = async (data: authApi.RegisterPayload): Promise<User> => {
    try {
      const response = await authApi.register(data)
      localStorage.setItem('smarthire_token', response.access_token)
      localStorage.setItem('smarthire_user', JSON.stringify(response.user))
      setToken(response.access_token)
      setUser(response.user)
      toast.success('Registration successful! Welcome to SmartHire AI.')
      return response.user
    } catch (err: any) {
      toast.error(err.message || 'Registration failed. Please try again.')
      throw err
    }
  }

  const logout = useCallback(() => {
    localStorage.removeItem('smarthire_token')
    localStorage.removeItem('smarthire_user')
    setToken(null)
    setUser(null)
    toast.success('You have been signed out.')
    window.location.href = '/login'
  }, [])

  const updateUser = useCallback((updatedUser: User) => {
    setUser(updatedUser)
    localStorage.setItem('smarthire_user', JSON.stringify(updatedUser))
  }, [])

  const value: AuthContextType = {
    user,
    token,
    isLoading,
    isAuthenticated: Boolean(token && user),
    login,
    register,
    logout,
    updateUser,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
