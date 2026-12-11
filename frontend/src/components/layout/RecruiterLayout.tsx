import React, { useState, useEffect } from 'react'
import { NavLink, Link, useLocation } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { getNotifications } from '@/api/notifications'
import { Notification } from '@/types'
import { Avatar } from '@/components/ui/Avatar'
import {
  Briefcase,
  LayoutDashboard,
  PlusCircle,
  FileSpreadsheet,
  Users,
  Search,
  Building2,
  Bell,
  Settings,
  LogOut,
  Menu,
  X,
  ShieldCheck,
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface RecruiterLayoutProps {
  children?: React.ReactNode
}

export const RecruiterLayout: React.FC<RecruiterLayoutProps> = ({ children }) => {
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
        // Fallback gracefully
      }
    }
    fetchNotifications()
  }, [location.pathname])

  useEffect(() => {
    setMobileMenuOpen(false)
  }, [location.pathname])

  const navItems = [
    { name: 'Dashboard', path: '/recruiter/dashboard', icon: LayoutDashboard },
    { name: 'Post a Job', path: '/recruiter/post-job', icon: PlusCircle },
    { name: 'Manage Jobs', path: '/recruiter/manage-jobs', icon: FileSpreadsheet },
    { name: 'View Applicants', path: '/recruiter/applicants', icon: Users },
    { name: 'Search Candidates', path: '/recruiter/search-candidates', icon: Search },
    { name: 'Company Profile', path: '/recruiter/company-profile', icon: Building2 },
    {
      name: 'Notifications',
      path: '/recruiter/notifications',
      icon: Bell,
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
    { name: 'Settings', path: '/recruiter/settings', icon: Settings },
  ]

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#0F1E33] text-slate-200 border-r border-[#172D4A]">
      {/* Brand Header */}
      <div className="h-16 flex items-center px-6 border-b border-slate-800">
        <Link to="/recruiter/dashboard" className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-sky-500 flex items-center justify-center text-[#0F1E33] font-bold shadow-sm">
            <Briefcase className="h-5 w-5" />
          </div>
          <div>
            <div className="text-base font-bold text-white leading-tight">SmartHire</div>
            <div className="text-[10px] font-semibold text-sky-400 tracking-wider uppercase flex items-center gap-1">
              <span>Recruiter Portal</span>
              <ShieldCheck className="h-3 w-3" />
            </div>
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
                  ? 'bg-sky-500 text-white font-semibold shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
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
                    isActive ? 'bg-white text-sky-600' : 'bg-sky-500/20 text-sky-300'
                  )}
                >
                  {item.badge}
                </span>
              )}
            </NavLink>
          )
        })}
      </nav>

      {/* Recruiter Info & Logout */}
      <div className="p-3 border-t border-slate-800 bg-[#0A1625]/50">
        <div className="flex items-center gap-3 p-2 rounded-lg bg-slate-800/40 border border-slate-700/50 mb-2">
          <Avatar fallback={user?.full_name || user?.email} size="sm" className="bg-sky-900 text-sky-200 border-sky-700" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-white truncate">{user?.full_name || 'Hiring Manager'}</p>
            <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={logout}
          className="flex w-full items-center gap-2.5 px-3 py-2 text-xs font-medium text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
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
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 w-64 max-w-full bg-[#0F1E33] shadow-xl z-50">
            <div className="absolute top-4 right-4">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1 rounded-md text-slate-400 hover:text-white"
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
                Talent Acquisition & Recruiting Pipeline
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/recruiter/notifications"
              className="relative p-2 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors"
              aria-label="View notifications"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-sky-500 ring-2 ring-white" />
              )}
            </Link>

            <div className="h-5 w-px bg-slate-200" />

            <Link to="/recruiter/company-profile" className="flex items-center gap-2 group">
              <Avatar fallback={user?.full_name || user?.email} size="sm" />
              <div className="hidden md:block text-left">
                <p className="text-xs font-semibold text-slate-800 group-hover:text-sky-600 transition-colors">
                  {user?.full_name || 'Recruiter'}
                </p>
                <p className="text-[10px] text-slate-400">Organization Settings</p>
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

export default RecruiterLayout
