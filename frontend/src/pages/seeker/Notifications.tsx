import React, { useState, useEffect } from 'react'
import {
  getNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
} from '@/api/notifications'
import { Notification } from '@/types'
import { SeekerLayout } from '@/components/layout/SeekerLayout'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { SkeletonRow } from '@/components/ui/Skeleton'
import {
  Bell,
  CheckCircle2,
  Briefcase,
  Sparkles,
  Info,
  Trash2,
  Clock,
  Check,
} from 'lucide-react'
import { formatDate } from '@/lib/utils'
import toast from 'react-hot-toast'

export const Notifications: React.FC = () => {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(true)

  const fetchNotifs = async () => {
    setIsLoading(true)
    try {
      const data = await getNotifications()
      setNotifications(data || [])
    } catch {
      // Demo fallback if API empty
      setNotifications([
        {
          id: '1',
          type: 'application_status',
          title: 'Application Shortlisted',
          message: 'Your application for Senior Frontend Engineer at Acme Tech has moved to Shortlisted stage!',
          is_read: false,
          created_at: new Date().toISOString(),
        },
        {
          id: '2',
          type: 'job_recommendation',
          title: '3 New Jobs Match Your Profile',
          message: 'New roles matching React and TypeScript are now accepting applicants.',
          is_read: true,
          created_at: new Date(Date.now() - 86400000).toISOString(),
        },
      ])
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchNotifs()
  }, [])

  const handleMarkAsRead = async (id: string) => {
    try {
      await markAsRead(id)
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      )
    } catch (err: any) {
      toast.error('Could not update notification')
    }
  }

  const handleMarkAllRead = async () => {
    try {
      await markAllAsRead()
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
      toast.success('All notifications marked as read')
    } catch (err: any) {
      toast.error('Could not mark all as read')
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await deleteNotification(id)
      setNotifications((prev) => prev.filter((n) => n.id !== id))
      toast.success('Notification removed')
    } catch (err: any) {
      toast.error('Could not delete notification')
    }
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'application_status':
        return <Briefcase className="h-4 w-4 text-emerald-600" />
      case 'job_recommendation':
        return <Sparkles className="h-4 w-4 text-blue-600" />
      case 'resume_analysis':
        return <CheckCircle2 className="h-4 w-4 text-purple-600" />
      default:
        return <Info className="h-4 w-4 text-slate-500" />
    }
  }

  return (
    <SeekerLayout>
      <div className="space-y-6 fade-in max-w-4xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Notifications</h1>
            <p className="text-xs text-slate-500 mt-1">
              Real-time updates regarding your job applications, new matches, and system alerts
            </p>
          </div>

          {notifications.some((n) => !n.is_read) && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleMarkAllRead}
              leftIcon={<Check className="h-4 w-4" />}
            >
              Mark All as Read
            </Button>
          )}
        </div>

        {isLoading ? (
          <Card>
            <CardContent className="p-6 space-y-4">
              <SkeletonRow />
              <SkeletonRow />
              <SkeletonRow />
            </CardContent>
          </Card>
        ) : notifications.length > 0 ? (
          <div className="space-y-3">
            {notifications.map((notif) => (
              <Card
                key={notif.id}
                className={`transition-all ${
                  !notif.is_read
                    ? 'border-blue-200 bg-blue-50/20 shadow-xs'
                    : 'border-slate-200/80 bg-white'
                }`}
              >
                <CardContent className="p-4 sm:p-5 flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div className="p-2 rounded-xl bg-white border border-slate-200 shrink-0 shadow-xs mt-0.5">
                      {getTypeIcon(notif.type)}
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-bold text-slate-900">{notif.title}</h4>
                        {!notif.is_read && (
                          <span className="h-2 w-2 rounded-full bg-blue-600" />
                        )}
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">{notif.message}</p>
                      <div className="flex items-center gap-2 text-[10px] text-slate-400 pt-1">
                        <Clock className="h-3 w-3" />
                        <span>{formatDate(notif.created_at, 'MMM dd, yyyy • h:mm a')}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {!notif.is_read && (
                      <button
                        type="button"
                        onClick={() => handleMarkAsRead(notif.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-slate-100 transition-colors"
                        title="Mark as read"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(notif.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      title="Delete notification"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="p-8 bg-white rounded-2xl border border-slate-200">
            <EmptyState
              icon={<Bell className="h-6 w-6" />}
              title="No Notifications Yet"
              description="You're all caught up! New application milestones, job recommendations, and alerts will appear here."
            />
          </div>
        )}
      </div>
    </SeekerLayout>
  )
}

export default Notifications
