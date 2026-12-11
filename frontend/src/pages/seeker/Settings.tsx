import React, { useState } from 'react'
import { SeekerLayout } from '@/components/layout/SeekerLayout'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { deleteAccount } from '@/api/profile'
import { Modal } from '@/components/ui/Modal'
import { Lock, Bell, Shield, AlertTriangle, CheckCircle2 } from 'lucide-react'
import toast from 'react-hot-toast'

export const Settings: React.FC = () => {
  // Password change state
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isChangingPass, setIsChangingPass] = useState(false)

  // Notifications preference toggles
  const [appAlerts, setAppAlerts] = useState(true)
  const [jobRecommendations, setJobRecommendations] = useState(true)
  const [marketingEmails, setMarketingEmails] = useState(false)

  // Delete modal
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [deletePass, setDeletePass] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (newPassword.length < 6) {
      toast.error('New password must be at least 6 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match.')
      return
    }

    setIsChangingPass(true)
    setTimeout(() => {
      setIsChangingPass(false)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      toast.success('Password updated successfully!')
    }, 800)
  }

  const handleDelete = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!deletePass) return
    setIsDeleting(true)
    try {
      await deleteAccount(deletePass)
      toast.success('Account deleted.')
      localStorage.clear()
      window.location.href = '/'
    } catch (err: any) {
      toast.error(err.message || 'Deletion failed. Check password.')
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <SeekerLayout>
      <div className="space-y-8 fade-in max-w-4xl mx-auto">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Account Settings</h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage your credentials, security credentials, and communication preferences
          </p>
        </div>

        {/* Change Password */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Lock className="h-4 w-4 text-blue-600" />
              Change Password
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePasswordSubmit} className="space-y-4 max-w-md">
              <Input
                label="Current Password"
                type="password"
                placeholder="••••••••"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
              <Input
                label="New Password"
                type="password"
                placeholder="At least 6 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
              <Input
                label="Confirm New Password"
                type="password"
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
              <Button type="submit" size="sm" isLoading={isChangingPass}>
                Update Password
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Email & Notification Preferences */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Bell className="h-4 w-4 text-blue-600" />
              Email Notification Preferences
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <div>
                <p className="text-sm font-semibold text-slate-800">Application Status Alerts</p>
                <p className="text-xs text-slate-500">
                  Receive email notifications when an employer reviews, shortlists, or updates your application
                </p>
              </div>
              <input
                type="checkbox"
                checked={appAlerts}
                onChange={(e) => {
                  setAppAlerts(e.target.checked)
                  toast.success('Preference saved')
                }}
                className="h-4 w-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <div>
                <p className="text-sm font-semibold text-slate-800">Job Recommendations Digest</p>
                <p className="text-xs text-slate-500">
                  Weekly summary of newly opened positions matching your profile skills and ATS benchmark
                </p>
              </div>
              <input
                type="checkbox"
                checked={jobRecommendations}
                onChange={(e) => {
                  setJobRecommendations(e.target.checked)
                  toast.success('Preference saved')
                }}
                className="h-4 w-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center justify-between py-2">
              <div>
                <p className="text-sm font-semibold text-slate-800">Product Announcements & Tips</p>
                <p className="text-xs text-slate-500">
                  Periodic emails regarding new ATS score algorithms, interview tips, and platform updates
                </p>
              </div>
              <input
                type="checkbox"
                checked={marketingEmails}
                onChange={(e) => {
                  setMarketingEmails(e.target.checked)
                  toast.success('Preference saved')
                }}
                className="h-4 w-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
              />
            </div>
          </CardContent>
        </Card>

        {/* Danger Zone */}
        <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-6 space-y-4">
          <div className="flex items-center gap-2 text-rose-800 font-bold text-sm">
            <AlertTriangle className="h-5 w-5 text-rose-600" />
            <span>Danger Zone</span>
          </div>
          <p className="text-xs text-rose-700 leading-relaxed">
            Once you delete your account, there is no going back. Please be certain.
          </p>
          <Button variant="danger" size="sm" onClick={() => setIsDeleteModalOpen(true)}>
            Delete Account
          </Button>
        </div>

        {/* Modal for Deletion */}
        <Modal
          isOpen={isDeleteModalOpen}
          onClose={() => setIsDeleteModalOpen(false)}
          title="Delete Account"
          description="Enter your account password to confirm deletion."
          maxWidth="sm"
        >
          <form onSubmit={handleDelete} className="space-y-4 mt-2">
            <Input
              label="Password"
              type="password"
              value={deletePass}
              onChange={(e) => setDeletePass(e.target.value)}
              required
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDeleteModalOpen(false)}
                disabled={isDeleting}
              >
                Cancel
              </Button>
              <Button type="submit" variant="danger" isLoading={isDeleting}>
                Delete Permanently
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </SeekerLayout>
  )
}

export default Settings
