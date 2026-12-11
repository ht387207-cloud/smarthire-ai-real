import React, { useState, useEffect } from 'react'
import { NavLink, Link, useLocation } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { getNotifications } from '@/api/notifications'
import { Notification } from '@/types'
import { Avatar } from '@/components/ui/Avatar'
import {
  Sparkles,
  LayoutDashboard,
  Search,
  FileSearch,
  Briefcase,
  Bookmark,
  User as UserIcon,
  Info,
  Bell,
  Settings,
  HelpCircle,
  LogOut,
  Menu,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface SeekerLayoutProps {
  children?: React.ReactNode
}

export const SeekerLayout: React.FC<SeekerLayoutProps> = ({ children }) => {
  const { user, logout } = useAuth()
  const location = useLocation()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState<number>(0)

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const notifs = await getNotifications()
        const safeNotifs = Array.isArray(notifs) ? notifs : []
        setUnreadCount(safeNotifs.filter((n: Notification) => !n.is_read).length)
      } catch {
        // Silently handle if notifications API is offline
      }
    }
    fetchNotifications()
  }, [location.pathname])

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileMenuOpen(false)
  }, [location.pathname])

  const navItems = [
    { name: 'Dashboard', path: '/seeker/dashboard', icon: LayoutDashboard },
    { name: 'Find Jobs', path: '/seeker/find-jobs', icon: Search },
    { name: 'Resume Analyzer', path: '/seeker/resume-analyzer', icon: FileSearch },
    { name: 'My Applications', path: '/seeker/applications', icon: Briefcase },
    { name: 'Saved Jobs', path: '/seeker/saved-jobs', icon: Bookmark },
    { name: 'Profile', path: '/seeker/profile', icon: UserIcon },
    { name: 'Information', path: '/seeker/information', icon: Info },
    {
      name: 'Notifications',
      path: '/seeker/notifications',
      icon: Bell,
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
    { name: 'Settings', path: '/seeker/settings', icon: Settings },
    { name: 'Help & FAQ', path: '/seeker/help', icon: HelpCircle },
  ]

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      {/* Brand Header */}
      <div className="h-16 flex items-center px-6 border-b border-slate-100">
        <Link to="/seeker/dashboard" className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-[#1E3A5F] flex items-center justify-center text-white shadow-sm">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="text-base font-bold text-[#1E3A5F] leading-tight">SmartHire</div>
            <div className="text-[10px] font-semibold text-blue-600 tracking-wider uppercase">Job Seeker</div>
          </div>
        </Link>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = location.pathname === item.path
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={cn(
                'flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors',
                isActive
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              )}
            >
              <div className="flex items-center gap-3">
                <Icon className={cn('h-4 w-4 shrink-0', isActive ? 'text-white' : 'text-slate-400')} />
                <span>{item.name}</span>
              </div>
              {item.badge !== undefined && (
                <span
                  className={cn(
                    'px-2 py-0.5 text-[11px] font-bold rounded-full',
                    isActive ? 'bg-white text-blue-600' : 'bg-blue-100 text-blue-700'
                  )}
                >
                  {item.badge}
                </span>
              )}
            </NavLink>
          )
        })}
      </nav>

      {/* User Info & Logout */}
      <div className="p-3 border-t border-slate-100">
        <div className="flex items-center gap-3 p-2 rounded-lg bg-slate-50 border border-slate-100 mb-2">
          <Avatar fallback={user?.full_name || user?.email} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-slate-800 truncate">{user?.full_name || 'Job Seeker'}</p>
            <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={logout}
          className="flex w-full items-center gap-2.5 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop Sidebar (240px wide) */}
      <aside className="hidden lg:block w-60 shrink-0 h-screen sticky top-0 z-30">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 w-64 max-w-full bg-white shadow-xl z-50">
            <div className="absolute top-4 right-4">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Container */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Navbar */}
        <header className="h-16 bg-white border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100"
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:block">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Job Seeker Workspace
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/seeker/notifications"
              className="relative p-2 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors"
              aria-label="View notifications"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-blue-600 ring-2 ring-white" />
              )}
            </Link>

            <div className="h-5 w-px bg-slate-200" />

            <Link to="/seeker/profile" className="flex items-center gap-2 group">
              <Avatar fallback={user?.full_name || user?.email} size="sm" />
              <div className="hidden md:block text-left">
                <p className="text-xs font-semibold text-slate-800 group-hover:text-blue-600 transition-colors">
                  {user?.full_name || 'My Profile'}
                </p>
                <p className="text-[10px] text-slate-400">View & Edit</p>
              </div>
            </Link>
          </div>
        </header>

        {/* Content Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  )
}

export default SeekerLayout
