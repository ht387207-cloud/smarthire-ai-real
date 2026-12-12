export type UserRole = 'job_seeker' | 'recruiter' | 'admin'

export interface User {
  id: string
  email: string
  role: UserRole
  full_name?: string
  is_active: boolean
  created_at: string
  updated_at?: string
}

export interface EducationItem {
  id: string
  institution: string
  degree: string
  field_of_study: string
  start_year: string
  end_year?: string
  grade?: string
  is_current?: boolean
}

export interface ExperienceItem {
  id: string
  company: string
  position: string
  location?: string
  start_date: string
  end_date?: string
  is_current?: boolean
  description: string
}

export interface ProjectItem {
  id: string
  title: string
  description: string
  url?: string
  technologies: string[]
  start_date?: string
  end_date?: string
}

export interface CertificationItem {
  id: string
  name: string
  issuer: string
  issue_date: string
  expiration_date?: string
  credential_url?: string
}

export interface JobSeekerProfile {
  id: string
  user_id: string
  full_name: string
  email?: string
  phone?: string
  headline?: string
  bio?: string
  location?: string
  current_title?: string
  desired_job_title?: string
  years_of_experience?: number
  skills: string[]
  target_roles?: string[]
  preferred_locations?: string[]
  preferred_work_modes?: string[]
  expected_salary_min?: number
  expected_salary_max?: number
  expected_salary_currency?: string
  linkedin_url?: string
  github_url?: string
  portfolio_url?: string
  avatar_url?: string
  education: EducationItem[]
  experience: ExperienceItem[]
  projects: ProjectItem[]
  certifications: CertificationItem[]
  created_at: string
  updated_at?: string
}

export interface RecruiterProfile {
  id: string
  user_id: string
  full_name: string
  email?: string
  phone?: string
  company_name: string
  company_id?: string
  position_title: string
  avatar_url?: string
  created_at: string
  updated_at?: string
}

export interface Company {
  id: string
  name: string
  description: string
  industry: string
  website: string
  company_size: string
  location: string
  logo_url?: string
  created_at: string
  updated_at?: string
}

export interface Resume {
  id: string
  original_filename: string
  is_validated: boolean
  validation_status: 'valid' | 'invalid' | 'warning' | 'pending'
  validation_message: string
  word_count: number
  detected_sections: string[]
  uploaded_at: string
  is_active: boolean
  parsed_skills?: string[]
  parsed_experience_years?: number
  file_url?: string
}

export interface ScoreSuggestion {
  category: string
  priority: 'high' | 'medium' | 'low'
  text: string
}

export interface ResumeAnalysis {
  id: string
  resume_id?: string
  job_id?: string
  job_title?: string
  total_score: number
  skills_score: number
  keyword_score: number
  experience_score: number
  education_score: number
  projects_score: number
  structure_score: number
  matching_skills: string[]
  missing_required_skills: string[]
  missing_preferred_skills: string[]
  matching_keywords: string[]
  missing_keywords: string[]
  formatting_warnings: string[]
  suggestions: ScoreSuggestion[]
  created_at: string
}

export interface JobMatchDetails {
  matching_skills: string[]
  missing_skills: string[]
  explanation: string
}

export interface Job {
  id: string
  recruiter_id?: string
  title: string
  company_name: string
  description: string
  responsibilities: string
  required_skills: string[]
  preferred_skills: string[]
  experience_level: 'entry' | 'mid' | 'senior' | 'lead' | 'executive'
  min_experience_years: number
  max_experience_years: number
  location: string
  work_mode: 'remote' | 'hybrid' | 'on_site'
  employment_type: 'full_time' | 'part_time' | 'contract' | 'internship'
  salary_min?: number
  salary_max?: number
  salary_currency: string
  application_deadline?: string
  vacancies: number
  status: 'draft' | 'published' | 'closed'
  is_sample: boolean
  posted_at: string
  updated_at?: string
  match_percentage?: number
  match_details?: JobMatchDetails
  applicant_count?: number
  has_applied?: boolean
  is_saved?: boolean
}

export interface ApplicationStatusHistory {
  id: string
  application_id?: string
  old_status: string
  new_status: string
  note?: string
  changed_at: string
}

export interface Application {
  id: string
  job_id: string
  seeker_id?: string
  resume_id?: string
  status: 'applied' | 'under_review' | 'shortlisted' | 'interview' | 'rejected' | 'offered' | 'withdrawn'
  compatibility_score?: number
  cover_letter?: string
  applied_at: string
  updated_at: string
  job?: Job
  seeker?: JobSeekerProfile
  resume?: Resume
  history?: ApplicationStatusHistory[]
}

export interface Notification {
  id: string
  user_id?: string
  type: 'application_status' | 'job_recommendation' | 'resume_analysis' | 'system' | 'new_applicant'
  title: string
  message: string
  is_read: boolean
  link?: string
  created_at: string
}

export interface SeekerDashboardStats {
  profile_completion: number
  latest_ats_score?: number
  recommended_jobs_count: number
  total_applications: number
  shortlisted_count: number
  interviews_count: number
  active_resume?: Resume
}

export interface RecruiterDashboardStats {
  total_jobs: number
  active_jobs: number
  total_applicants: number
  new_applications: number
  shortlisted_count: number
  rejected_count: number
}

export interface SavedJob {
  id: string
  job_id: string
  user_id?: string
  job: Job
  saved_at: string
}

export interface RecruiterNote {
  id: string
  application_id: string
  recruiter_id: string
  recruiter_name?: string
  note: string
  created_at: string
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

export interface JobFilterParams {
  search?: string
  skills?: string[]
  location?: string
  work_mode?: string
  employment_type?: string
  experience_level?: string
  min_salary?: number
  max_salary?: number
  sort_by?: 'latest' | 'match' | 'salary'
  page?: number
  page_size?: number
}

export interface ApplicationsChartData {
  date: string
  applications: number
}

export interface ScoreHistoryChartData {
  date: string
  score: number
  label?: string
}

export interface StatusDistributionChartData {
  name: string
  value: number
  color: string
}

export interface ApplicantsPerJobChartData {
  title: string
  applicants: number
  shortlisted: number
}

export interface MatchScoreDistributionData {
  range: string
  count: number
}
