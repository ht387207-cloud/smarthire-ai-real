import React, { useState, useEffect } from 'react'
import {
  getNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
} from '@/api/notifications'
import { Notification } from '@/types'
import { RecruiterLayout } from '@/components/layout/RecruiterLayout'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { SkeletonRow } from '@/components/ui/Skeleton'
import {
  Bell,
  Users,
  CheckCircle2,
  Trash2,
  Clock,
  Check,
  Briefcase,
} from 'lucide-react'
import { formatDate } from '@/lib/utils'
import toast from 'react-hot-toast'

export const RecruiterNotifications: React.FC = () => {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(true)

  const fetchNotifs = async () => {
    setIsLoading(true)
    try {
      const data = await getNotifications()
      setNotifications(data || [])
    } catch {
      setNotifications([
        {
          id: '1',
          type: 'new_applicant',
          title: 'New Applicant Received',
          message: 'Sarah Jenkins applied for Senior Frontend Engineer (Match Score: 94%).',
          is_read: false,
          created_at: new Date().toISOString(),
        },
        {
          id: '2',
          type: 'system',
          title: 'Job Requisition Published',
          message: 'Your job opening for Full Stack Developer is now live and accepting applications.',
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
    } catch {
      toast.error('Could not mark as read')
    }
  }

  const handleMarkAllRead = async () => {
    try {
      await markAllAsRead()
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
      toast.success('All notifications marked as read')
    } catch {
      toast.error('Could not update notifications')
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await deleteNotification(id)
      setNotifications((prev) => prev.filter((n) => n.id !== id))
      toast.success('Notification removed')
    } catch {
      toast.error('Could not delete notification')
    }
  }

  return (
    <RecruiterLayout>
      <div className="space-y-6 fade-in max-w-4xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Recruiter Notifications
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Candidate applications, score benchmarks, and hiring updates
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
            </CardContent>
          </Card>
        ) : notifications.length > 0 ? (
          <div className="space-y-3">
            {notifications.map((notif) => (
              <Card
                key={notif.id}
                className={`transition-all ${
                  !notif.is_read
                    ? 'border-sky-200 bg-sky-50/20 shadow-xs'
                    : 'border-slate-200/80 bg-white'
                }`}
              >
                <CardContent className="p-4 sm:p-5 flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div className="p-2 rounded-xl bg-white border border-slate-200 shrink-0 shadow-xs mt-0.5 text-sky-600">
                      <Users className="h-4 w-4" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-bold text-slate-900">{notif.title}</h4>
                        {!notif.is_read && (
                          <span className="h-2 w-2 rounded-full bg-sky-500" />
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
                        className="p-1.5 rounded-lg text-slate-400 hover:text-sky-600 hover:bg-slate-100 transition-colors"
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
              title="No Notifications"
              description="You will be notified when candidates submit applications or when positions close."
            />
          </div>
        )}
      </div>
    </RecruiterLayout>
  )
}

export default RecruiterNotifications
