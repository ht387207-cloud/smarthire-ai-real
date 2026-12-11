import { useState } from 'react'
import { Shield, Bell, Trash2, Eye, EyeOff, Lock } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../hooks/useToast'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import api from '../../api/client'

export default function RecruiterSettings() {
  const { logout } = useAuth()
  const toast = useToast()
  const [showConfirmDelete, setShowConfirmDelete] = useState(false)

  // Password change state
  const [passwords, setPasswords] = useState({ current: '', newPass: '', confirm: '' })
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [pwLoading, setPwLoading] = useState(false)
  const [pwErrors, setPwErrors] = useState<Record<string, string>>({})

  // Notification prefs (display-only without email configured)
  const [notifPrefs] = useState({
    new_applicant: true,
    status_updates: true,
    weekly_summary: false,
  })

  const validatePasswords = () => {
    const errs: Record<string, string> = {}
    if (!passwords.current) errs.current = 'Current password is required.'
    if (!passwords.newPass) errs.newPass = 'New password is required.'
    else if (passwords.newPass.length < 8) errs.newPass = 'Password must be at least 8 characters.'
    if (passwords.newPass !== passwords.confirm) errs.confirm = 'Passwords do not match.'
    setPwErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleChangePassword = async () => {
    if (!validatePasswords()) return
    setPwLoading(true)
    try {
      await api.post('/users/change-password', {
        current_password: passwords.current,
        new_password: passwords.newPass,
      })
      toast.success('Password updated successfully.')
      setPasswords({ current: '', newPass: '', confirm: '' })
      setPwErrors({})
    } catch (err: any) {
      const msg = err?.response?.data?.detail ?? 'Failed to update password.'
      toast.error(msg)
    } finally {
      setPwLoading(false)
    }
  }

  const handleDeleteAccount = async () => {
    try {
      await api.delete('/users/account')
      toast.success('Account deleted.')
      logout()
    } catch {
      toast.error('Failed to delete account. Please try again.')
    }
  }

  return (
    <div className="page-container max-w-2xl mx-auto fade-in">
      <div className="page-header">
        <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
        <p className="text-slate-500 mt-1">Manage your account security and preferences.</p>
      </div>

      <div className="space-y-6">
        {/* ── Change Password ─────────────────────────────────── */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Lock className="w-4 h-4 text-blue-600" />
              </div>
              <div>
                <CardTitle className="text-base">Change Password</CardTitle>
                <CardDescription>Keep your account secure with a strong password.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="relative">
              <Input
                label="Current Password"
                type={showCurrent ? 'text' : 'password'}
                value={passwords.current}
                onChange={e => setPasswords(p => ({ ...p, current: e.target.value }))}
                error={pwErrors.current}
                placeholder="Enter current password"
              />
              <button
                type="button"
                onClick={() => setShowCurrent(v => !v)}
                className="absolute right-3 top-8 text-slate-400 hover:text-slate-600"
              >
                {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <div className="relative">
              <Input
                label="New Password"
                type={showNew ? 'text' : 'password'}
                value={passwords.newPass}
                onChange={e => setPasswords(p => ({ ...p, newPass: e.target.value }))}
                error={pwErrors.newPass}
                placeholder="At least 8 characters"
              />
              <button
                type="button"
                onClick={() => setShowNew(v => !v)}
                className="absolute right-3 top-8 text-slate-400 hover:text-slate-600"
              >
                {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {/* Password strength */}
            {passwords.newPass && (
              <div className="space-y-1">
                <p className="text-xs text-slate-500">Password strength</p>
                <div className="flex gap-1">
                  {[1,2,3,4].map(i => {
                    const score = [
                      passwords.newPass.length >= 8,
                      /[A-Z]/.test(passwords.newPass),
                      /[0-9]/.test(passwords.newPass),
                      /[^A-Za-z0-9]/.test(passwords.newPass),
                    ].filter(Boolean).length
                    return (
                      <div
                        key={i}
                        className={`h-1.5 flex-1 rounded-full transition-colors ${
                          i <= score
                            ? score <= 1 ? 'bg-red-400'
                            : score === 2 ? 'bg-amber-400'
                            : score === 3 ? 'bg-blue-400'
                            : 'bg-emerald-500'
                            : 'bg-slate-200'
                        }`}
                      />
                    )
                  })}
                </div>
              </div>
            )}

            <Input
              label="Confirm New Password"
              type="password"
              value={passwords.confirm}
              onChange={e => setPasswords(p => ({ ...p, confirm: e.target.value }))}
              error={pwErrors.confirm}
              placeholder="Re-enter new password"
            />

            <Button
              variant="primary"
              onClick={handleChangePassword}
              isLoading={pwLoading}
              className="w-full sm:w-auto"
            >
              Update Password
            </Button>
          </CardContent>
        </Card>

        {/* ── Notification Preferences ──────────────────────── */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <div className="p-2 bg-amber-100 rounded-lg">
                <Bell className="w-4 h-4 text-amber-600" />
              </div>
              <div>
                <CardTitle className="text-base">Notification Preferences</CardTitle>
                <CardDescription>
                  In-app notifications are always active. Email notifications require SMTP configuration.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[
                { key: 'new_applicant', label: 'New applicant for your jobs', desc: 'Get notified when someone applies.' },
                { key: 'status_updates', label: 'Application status updates', desc: 'When you change a candidate status.' },
                { key: 'weekly_summary', label: 'Weekly summary digest', desc: 'Weekly overview of your hiring activity.' },
              ].map(item => (
                <div key={item.key} className="flex items-start justify-between py-2 border-b border-slate-100 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-slate-800">{item.label}</p>
                    <p className="text-xs text-slate-500">{item.desc}</p>
                  </div>
                  <div className="flex items-center gap-2 ml-4">
                    <div
                      className={`w-10 h-5 rounded-full transition-colors ${
                        notifPrefs[item.key as keyof typeof notifPrefs] ? 'bg-blue-500' : 'bg-slate-200'
                      } relative cursor-not-allowed opacity-60`}
                      title="Requires email configuration"
                    >
                      <div
                        className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                          notifPrefs[item.key as keyof typeof notifPrefs] ? 'translate-x-5' : 'translate-x-0.5'
                        }`}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-slate-400 flex items-center gap-1">
              <Shield className="w-3 h-3" />
              Email notifications require SMTP configuration in the backend environment.
            </p>
          </CardContent>
        </Card>

        {/* ── Security Info ───────────────────────────────── */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <div className="p-2 bg-emerald-100 rounded-lg">
                <Shield className="w-4 h-4 text-emerald-600" />
              </div>
              <div>
                <CardTitle className="text-base">Account Security</CardTitle>
                <CardDescription>Tips to keep your recruiter account secure.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-slate-600">
              <li className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Use a unique password not used on other sites.
              </li>
              <li className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Include uppercase, numbers, and special characters.
              </li>
              <li className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Log out from shared or public devices.
              </li>
              <li className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Candidate data is only visible to you and the candidate.
              </li>
            </ul>
          </CardContent>
        </Card>

        {/* ── Danger Zone ─────────────────────────────────── */}
        <Card className="border border-red-200">
          <CardHeader>
            <div className="flex items-center gap-2">
              <div className="p-2 bg-red-100 rounded-lg">
                <Trash2 className="w-4 h-4 text-red-600" />
              </div>
              <div>
                <CardTitle className="text-base text-red-700">Danger Zone</CardTitle>
                <CardDescription>Irreversible and destructive actions.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-sm font-medium text-red-800 mb-1">Delete Recruiter Account</p>
              <p className="text-sm text-red-700 mb-4">
                Permanently deletes your account, company profile, all job listings, and all associated
                applicant data. This cannot be undone.
              </p>
              <Button variant="danger" size="sm" onClick={() => setShowConfirmDelete(true)}>
                Delete My Account
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        isOpen={showConfirmDelete}
        onClose={() => setShowConfirmDelete(false)}
        onConfirm={handleDeleteAccount}
        title="Delete Recruiter Account?"
        message="This will permanently delete your account, all jobs you posted, and all applicant records. This action cannot be undone."
        confirmText="Yes, Delete Account"
        variant="danger"
      />
    </div>
  )
}
