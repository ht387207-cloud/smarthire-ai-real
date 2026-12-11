import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, parseISO, isValid } from 'date-fns'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(dateString?: string | null, formatStr: string = 'MMM dd, yyyy'): string {
  if (!dateString) return 'N/A'
  try {
    const date = parseISO(dateString)
    if (!isValid(date)) return 'N/A'
    return format(date, formatStr)
  } catch {
    return 'N/A'
  }
}

export function formatSalary(min?: number, max?: number, currency: string = '$'): string {
  if (!min && !max) return 'Salary undisclosed'
  const symbol = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : currency || '$'
  if (min && max) {
    return `${symbol}${min.toLocaleString()} - ${symbol}${max.toLocaleString()}`
  }
  if (min) {
    return `From ${symbol}${min.toLocaleString()}`
  }
  return `Up to ${symbol}${max?.toLocaleString()}`
}

export function getStatusColor(status: string): string {
  switch (status?.toLowerCase()) {
    case 'applied':
      return 'bg-blue-50 text-blue-700 border-blue-200'
    case 'under_review':
      return 'bg-amber-50 text-amber-700 border-amber-200'
    case 'shortlisted':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200'
    case 'interview':
      return 'bg-purple-50 text-purple-700 border-purple-200'
    case 'offered':
      return 'bg-green-100 text-green-800 border-green-300'
    case 'rejected':
      return 'bg-rose-50 text-rose-700 border-rose-200'
    case 'withdrawn':
      return 'bg-slate-100 text-slate-700 border-slate-300'
    case 'published':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200'
    case 'draft':
      return 'bg-slate-100 text-slate-700 border-slate-200'
    case 'closed':
      return 'bg-rose-50 text-rose-700 border-rose-200'
    case 'valid':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200'
    case 'warning':
      return 'bg-amber-50 text-amber-700 border-amber-200'
    case 'invalid':
      return 'bg-rose-50 text-rose-700 border-rose-200'
    default:
      return 'bg-slate-50 text-slate-700 border-slate-200'
  }
}

export function getStatusLabel(status: string): string {
  switch (status?.toLowerCase()) {
    case 'applied':
      return 'Applied'
    case 'under_review':
      return 'Under Review'
    case 'shortlisted':
      return 'Shortlisted'
    case 'interview':
      return 'Interview'
    case 'offered':
      return 'Offer Extended'
    case 'rejected':
      return 'Declined'
    case 'withdrawn':
      return 'Withdrawn'
    case 'published':
      return 'Active / Published'
    case 'draft':
      return 'Draft'
    case 'closed':
      return 'Closed'
    case 'valid':
      return 'Verified'
    case 'warning':
      return 'Needs Attention'
    case 'invalid':
      return 'Invalid Document'
    default:
      return status ? status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : 'Unknown'
  }
}

export function getScoreColor(score: number): string {
  if (score >= 80) return 'text-emerald-600'
  if (score >= 60) return 'text-amber-500'
  return 'text-rose-500'
}

export function getScoreBgColor(score: number): string {
  if (score >= 80) return 'bg-emerald-50 border-emerald-200 text-emerald-700'
  if (score >= 60) return 'bg-amber-50 border-amber-200 text-amber-700'
  return 'bg-rose-50 border-rose-200 text-rose-700'
}

export function getScoreProgressColor(score: number): string {
  if (score >= 80) return 'bg-emerald-500'
  if (score >= 60) return 'bg-amber-500'
  return 'bg-rose-500'
}

export function getExperienceLevelLabel(level: string): string {
  switch (level?.toLowerCase()) {
    case 'entry':
      return 'Entry-Level (0-2 yrs)'
    case 'mid':
      return 'Mid-Level (3-5 yrs)'
    case 'senior':
      return 'Senior (5-8 yrs)'
    case 'lead':
      return 'Lead / Principal (8+ yrs)'
    case 'executive':
      return 'Executive / Director'
    default:
      return level || 'All Levels'
  }
}

export function getWorkModeLabel(mode: string): string {
  switch (mode?.toLowerCase()) {
    case 'remote':
      return 'Remote'
    case 'hybrid':
      return 'Hybrid'
    case 'on_site':
      return 'On-Site'
    default:
      return mode || 'Not Specified'
  }
}

export function getEmploymentTypeLabel(type: string): string {
  switch (type?.toLowerCase()) {
    case 'full_time':
      return 'Full-time'
    case 'part_time':
      return 'Part-time'
    case 'contract':
      return 'Contract'
    case 'internship':
      return 'Internship'
    default:
      return type || 'Full-time'
  }
}

export function truncateText(text: string, maxLength: number): string {
  if (!text) return ''
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength) + '...'
}

export function calculateProfileCompletion(profile: any): number {
  if (!profile) return 0
  let score = 0
  if (profile.full_name) score += 15
  if (profile.headline) score += 15
  if (profile.bio) score += 10
  if (profile.phone || profile.location) score += 10
  if (Array.isArray(profile.skills) && profile.skills.length > 0) score += 20
  if (Array.isArray(profile.experience) && profile.experience.length > 0) score += 15
  if (Array.isArray(profile.education) && profile.education.length > 0) score += 10
  if (profile.linkedin_url || profile.github_url || profile.portfolio_url) score += 5
  return Math.min(100, score)
}
