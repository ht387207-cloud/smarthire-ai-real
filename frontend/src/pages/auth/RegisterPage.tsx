import React, { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { sendOtp } from '@/api/auth'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import {
  Sparkles,
  UserCheck,
  Building2,
  Mail,
  Lock,
  User,
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  Briefcase,
  ShieldCheck,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import toast from 'react-hot-toast'

export const RegisterPage: React.FC = () => {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const initialRole = searchParams.get('role') === 'recruiter' ? 'recruiter' : 'job_seeker'

  const [role, setRole] = useState<'job_seeker' | 'recruiter'>(initialRole)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [step, setStep] = useState<'details' | 'otp'>('details')
  const [otp, setOtp] = useState('')
  const [otpNotice, setOtpNotice] = useState<string | null>(null)
  const [devOtpPreview, setDevOtpPreview] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Password strength logic
  const calculatePasswordStrength = (pass: string) => {
    if (!pass) return { score: 0, label: '', color: 'bg-slate-200' }
    let score = 0
    if (pass.length >= 8) score += 1
    if (/[A-Z]/.test(pass)) score += 1
    if (/[0-9]/.test(pass)) score += 1
    if (/[^A-Za-z0-9]/.test(pass)) score += 1

    if (score <= 1) return { score: 25, label: 'Weak', color: 'bg-rose-500' }
    if (score <= 2) return { score: 50, label: 'Fair', color: 'bg-amber-500' }
    if (score === 3) return { score: 75, label: 'Good', color: 'bg-sky-500' }
    return { score: 100, label: 'Strong', color: 'bg-emerald-500' }
  }

  const strength = calculatePasswordStrength(password)

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    setError(null)
    setOtpNotice(null)
    setDevOtpPreview(null)

    if (!fullName.trim() || !email.trim() || !password) {
      setError('Please fill in all required fields.')
      return
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    if (role === 'recruiter' && !companyName.trim()) {
      setError('Please provide your company or organization name.')
      return
    }

    setIsLoading(true)
    try {
      const res = await sendOtp(email.trim())
      setOtpNotice(res.message)
      setDevOtpPreview(res.dev_otp || null)
      setStep('otp')
      toast.success(res.delivery === 'email' ? 'Verification OTP sent to your email!' : 'Verification OTP generated!')
    } catch (err: any) {
      setError(err.message || 'Could not send OTP. Please use a valid real email address.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (step === 'details') {
      await handleSendOtp()
      return
    }

    setError(null)
    if (otp.trim().length !== 6) {
      setError('Please enter the 6-digit verification OTP.')
      return
    }

    setIsLoading(true)
    try {
      const user = await register({
        full_name: fullName.trim(),
        email: email.trim(),
        password,
        role,
        otp: otp.trim(),
        company_name: role === 'recruiter' ? companyName.trim() : undefined,
      })

      if (user.role === 'recruiter') {
        navigate('/recruiter/dashboard')
      } else {
        navigate('/seeker/dashboard')
      }
    } catch (err: any) {
      setError(err.message || 'OTP verification or registration failed.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-center bg-slate-50 py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-lg text-center">
        <Link to="/" className="inline-flex items-center gap-2.5 mb-4 group">
          <div className="h-11 w-11 rounded-xl bg-[#1E3A5F] flex items-center justify-center text-white shadow-sm transition-transform group-hover:scale-105">
            <Sparkles className="h-6 w-6" />
          </div>
          <span className="text-2xl font-bold tracking-tight text-[#1E3A5F]">
            SmartHire <span className="text-blue-600">AI</span>
          </span>
        </Link>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Create Your Account</h2>
        <p className="mt-1 text-sm text-slate-500">
          Get started with intelligent career scoring and talent discovery
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-lg">
        <div className="bg-white py-8 px-6 shadow-card rounded-2xl border border-slate-200/80 sm:px-10 space-y-6">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-700 font-medium">
              {error}
            </div>
          )}

          {/* Role Selection Cards */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
              Select Your Account Type
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole('job_seeker')}
                className={cn(
                  'p-4 rounded-xl border-2 text-left transition-all duration-150 flex flex-col justify-between',
                  role === 'job_seeker'
                    ? 'border-[#1E3A5F] bg-blue-50/40 shadow-sm'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                )}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={cn(
                      'p-2 rounded-lg',
                      role === 'job_seeker' ? 'bg-[#1E3A5F] text-white' : 'bg-slate-100 text-slate-600'
                    )}
                  >
                    <UserCheck className="h-5 w-5" />
                  </div>
                  <span className="font-bold text-sm text-slate-900">I'm Looking for a Job</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-2">
                  Analyze resumes, view ATS scores, and discover tailored positions.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setRole('recruiter')}
                className={cn(
                  'p-4 rounded-xl border-2 text-left transition-all duration-150 flex flex-col justify-between',
                  role === 'recruiter'
                    ? 'border-[#1E3A5F] bg-blue-50/40 shadow-sm'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                )}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={cn(
                      'p-2 rounded-lg',
                      role === 'recruiter' ? 'bg-[#1E3A5F] text-white' : 'bg-slate-100 text-slate-600'
                    )}
                  >
                    <Building2 className="h-5 w-5" />
                  </div>
                  <span className="font-bold text-sm text-slate-900">I'm Hiring Talent</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-2">
                  Post openings, filter applicants, and source qualified candidates.
                </p>
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {step === 'details' ? (
              <>
                <Input
                  label="Full Name"
                  placeholder="e.g. Sarah Jenkins"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  leftIcon={<User className="h-4 w-4 text-slate-400" />}
                />

                {role === 'recruiter' && (
                  <Input
                    label="Company / Organization Name"
                    placeholder="e.g. Acme Technologies Inc."
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    leftIcon={<Briefcase className="h-4 w-4 text-slate-400" />}
                  />
                )}

                <Input
                  label="Email Address"
                  type="email"
                  placeholder="name@gmail.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  leftIcon={<Mail className="h-4 w-4 text-slate-400" />}
                />

                <div className="space-y-1.5">
                  <Input
                    label="Create Password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="At least 6 characters"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    leftIcon={<Lock className="h-4 w-4 text-slate-400" />}
                    rightIcon={
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="text-slate-400 hover:text-slate-600 focus:outline-none"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    }
                  />
                  {/* Password strength indicator */}
                  {password && (
                    <div className="space-y-1 pt-1">
                      <div className="flex justify-between items-center text-[10px] font-semibold text-slate-500">
                        <span>Password Strength:</span>
                        <span className="text-slate-700">{strength.label}</span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={cn('h-full transition-all duration-300', strength.color)}
                          style={{ width: `${strength.score}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <Input
                  label="Confirm Password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Re-enter password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  leftIcon={<Lock className="h-4 w-4 text-slate-400" />}
                />

                <Button
                  type="submit"
                  className="w-full mt-4"
                  isLoading={isLoading}
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  Send Verification OTP
                </Button>
              </>
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4 space-y-1">
                  <div className="flex items-center gap-2 text-xs font-bold text-blue-900">
                    <ShieldCheck className="h-4 w-4 text-blue-600" />
                    <span>Verify Email: {email.trim()}</span>
                  </div>
                  <p className="text-xs text-blue-800">{otpNotice}</p>
                  {devOtpPreview && (
                    <p className="text-xs font-mono font-bold text-amber-900 bg-amber-100 border border-amber-200 rounded-lg px-3 py-1.5 mt-2">
                      Preview OTP (SMTP not configured on server): {devOtpPreview}
                    </p>
                  )}
                </div>

                <Input
                  label="Enter 6-Digit OTP"
                  placeholder="123456"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  leftIcon={<ShieldCheck className="h-4 w-4 text-slate-400" />}
                />

                <Button
                  type="submit"
                  className="w-full"
                  isLoading={isLoading}
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  Verify OTP & Create Account
                </Button>

                <div className="flex items-center justify-between text-xs pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setStep('details')
                      setOtp('')
                      setError(null)
                    }}
                    className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800 font-medium"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Change Email
                  </button>
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => handleSendOtp()}
                    className="text-blue-600 hover:text-blue-800 font-semibold"
                  >
                    Resend OTP
                  </button>
                </div>
              </div>
            )}
          </form>

          <div className="text-center pt-2 text-xs text-slate-500">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-blue-600 hover:text-blue-800">
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default RegisterPage
