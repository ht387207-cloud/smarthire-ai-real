import React, { useState, useEffect } from 'react'
import { getProfile, updateProfile, uploadAvatar } from '@/api/profile'
import {
  JobSeekerProfile,
  EducationItem,
  ExperienceItem,
  ProjectItem,
  CertificationItem,
} from '@/types'
import { SeekerLayout } from '@/components/layout/SeekerLayout'
import { Tabs } from '@/components/ui/Tabs'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Avatar } from '@/components/ui/Avatar'
import { Progress } from '@/components/ui/Progress'
import { Modal } from '@/components/ui/Modal'
import {
  User,
  GraduationCap,
  Briefcase,
  Code,
  Globe,
  Sliders,
  Plus,
  Pencil,
  Trash2,
  Camera,
  CheckCircle2,
  Award,
} from 'lucide-react'
import { calculateProfileCompletion } from '@/lib/utils'
import toast from 'react-hot-toast'

function normalizeProfileFromApi(data: any): JobSeekerProfile {
  const rawExp = Array.isArray(data?.work_experience)
    ? data.work_experience
    : Array.isArray(data?.experience)
    ? data.experience
    : []
  const experience: ExperienceItem[] = rawExp.map((item: any, idx: number) => ({
    id: item.id || `exp-${idx}-${item.company || ''}`,
    company: item.company || '',
    position: item.position || item.title || '',
    location: item.location || '',
    start_date: item.start_date || '',
    end_date: item.end_date || (item.current ? 'Present' : ''),
    is_current: Boolean(item.is_current ?? item.current),
    description: item.description || '',
  }))

  const rawEdu = Array.isArray(data?.education) ? data.education : []
  const education: EducationItem[] = rawEdu.map((item: any, idx: number) => ({
    id: item.id || `edu-${idx}-${item.institution || ''}`,
    institution: item.institution || '',
    degree: item.degree || '',
    field_of_study: item.field_of_study || item.field || '',
    start_year: item.start_year ? String(item.start_year) : '',
    end_year: item.end_year ? String(item.end_year) : '',
  }))

  const rawProj = Array.isArray(data?.projects) ? data.projects : []
  const projects: ProjectItem[] = rawProj.map((item: any, idx: number) => ({
    id: item.id || `proj-${idx}-${item.name || item.title || ''}`,
    title: item.title || item.name || '',
    description: item.description || '',
    url: item.url || item.github_url || '',
    technologies: Array.isArray(item.technologies) ? item.technologies : [],
  }))

  const rawCert = Array.isArray(data?.certifications) ? data.certifications : []
  const certifications: CertificationItem[] = rawCert.map((item: any, idx: number) => ({
    id: item.id || `cert-${idx}-${item.name || ''}`,
    name: item.name || '',
    issuer: item.issuer || '',
    issue_date: item.issue_date || (item.year ? String(item.year) : ''),
    credential_url: item.credential_url || item.url || '',
  }))

  return {
    ...data,
    skills: Array.isArray(data?.skills) ? data.skills : [],
    education,
    experience,
    projects,
    certifications,
  }
}

function buildProfileUpdatePayload(p: JobSeekerProfile): Record<string, any> {
  return {
    full_name: p.full_name,
    headline: p.headline,
    bio: p.bio,
    phone: p.phone,
    location: p.location,
    desired_job_title: p.desired_job_title,
    skills: p.skills,
    linkedin_url: p.linkedin_url,
    github_url: p.github_url,
    portfolio_url: p.portfolio_url,
    expected_salary_min: p.expected_salary_min,
    expected_salary_max: p.expected_salary_max,
    // Backend stores work_experience / education / projects / certifications
    work_experience: p.experience.map((e) => ({
      id: e.id,
      company: e.company,
      title: e.position,
      position: e.position,
      location: e.location || '',
      start_date: e.start_date || '',
      end_date: e.end_date || '',
      current: (e.end_date || '').toLowerCase() === 'present',
      description: e.description || '',
    })),
    education: p.education.map((e) => ({
      id: e.id,
      institution: e.institution,
      degree: e.degree,
      field: e.field_of_study,
      field_of_study: e.field_of_study,
      start_year: e.start_year,
      end_year: e.end_year,
    })),
    projects: p.projects.map((pr) => ({
      id: pr.id,
      name: pr.title,
      title: pr.title,
      description: pr.description,
      url: pr.url,
      technologies: pr.technologies || [],
    })),
    certifications: p.certifications.map((c) => ({
      id: c.id,
      name: c.name,
      issuer: c.issuer,
      issue_date: c.issue_date,
      credential_url: c.credential_url,
    })),
  }
}

export const Profile: React.FC = () => {
  const [profile, setProfile] = useState<JobSeekerProfile | null>(null)
  const [activeTab, setActiveTab] = useState<string>('basic')
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [isSaving, setIsSaving] = useState<boolean>(false)
  const [skillInput, setSkillInput] = useState<string>('')

  // Sub-item modals state
  const [isEduModalOpen, setIsEduModalOpen] = useState(false)
  const [eduForm, setEduForm] = useState<Partial<EducationItem>>({})

  const [isExpModalOpen, setIsExpModalOpen] = useState(false)
  const [expForm, setExpForm] = useState<Partial<ExperienceItem>>({})

  const [isProjModalOpen, setIsProjModalOpen] = useState(false)
  const [projForm, setProjForm] = useState<Partial<ProjectItem>>({ technologies: [] })
  const [projTechInput, setProjTechInput] = useState('')

  const [isCertModalOpen, setIsCertModalOpen] = useState(false)
  const [certForm, setCertForm] = useState<Partial<CertificationItem>>({})

  useEffect(() => {
    const fetchProfileData = async () => {
      setIsLoading(true)
      try {
        const data = await getProfile()
        setProfile(normalizeProfileFromApi(data))
      } catch {
        toast.error('Failed to load your profile.')
      } finally {
        setIsLoading(false)
      }
    }
    fetchProfileData()
  }, [])

  const persistProfile = async (nextProfile: JobSeekerProfile, successMessage = 'Profile changes saved!') => {
    setIsSaving(true)
    try {
      const updated = await updateProfile(buildProfileUpdatePayload(nextProfile) as any)
      setProfile(normalizeProfileFromApi(updated))
      toast.success(successMessage)
    } catch (err: any) {
      toast.error(err.message || 'Failed to update profile.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!profile) return
    await persistProfile(profile)
  }

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      const res = await uploadAvatar(file)
      if (profile) {
        setProfile({ ...profile, avatar_url: res.avatar_url })
      }
      toast.success('Avatar uploaded!')
    } catch (err: any) {
      toast.error(err.message || 'Avatar upload failed')
    }
  }

  // Skills Tag helpers
  const handleAddSkill = (e: React.KeyboardEvent | React.MouseEvent) => {
    if ('key' in e && e.key !== 'Enter') return
    e.preventDefault()
    if (!skillInput.trim() || !profile) return

    if (!profile.skills.includes(skillInput.trim())) {
      setProfile({
        ...profile,
        skills: [...profile.skills, skillInput.trim()],
      })
    }
    setSkillInput('')
  }

  const handleRemoveSkill = (skill: string) => {
    if (!profile) return
    setProfile({
      ...profile,
      skills: profile.skills.filter((s) => s !== skill),
    })
  }

  // Education Helpers
  const handleSaveEducation = async () => {
    if (!eduForm.institution || !eduForm.degree || !profile) return
    const newItem: EducationItem = {
      id: eduForm.id || `edu-${Date.now()}`,
      institution: eduForm.institution,
      degree: eduForm.degree,
      field_of_study: eduForm.field_of_study || '',
      start_year: eduForm.start_year || '',
      end_year: eduForm.end_year || '',
    }
    const nextEducation = eduForm.id
      ? profile.education.map((e) => (e.id === eduForm.id ? newItem : e))
      : [...profile.education, newItem]
    const nextProfile = { ...profile, education: nextEducation }
    setProfile(nextProfile)
    setIsEduModalOpen(false)
    setEduForm({})
    await persistProfile(nextProfile, 'Education saved!')
  }

  // Experience Helpers
  const handleSaveExperience = async () => {
    if (!expForm.company || !expForm.position || !profile) return
    const newItem: ExperienceItem = {
      id: expForm.id || `exp-${Date.now()}`,
      company: expForm.company,
      position: expForm.position,
      location: expForm.location || '',
      start_date: expForm.start_date || '',
      end_date: expForm.end_date || '',
      description: expForm.description || '',
    }
    const nextExperience = expForm.id
      ? profile.experience.map((e) => (e.id === expForm.id ? newItem : e))
      : [...profile.experience, newItem]
    const nextProfile = { ...profile, experience: nextExperience }
    setProfile(nextProfile)
    setIsExpModalOpen(false)
    setExpForm({})
    await persistProfile(nextProfile, 'Work experience updated!')
  }

  // Project Helpers
  const handleSaveProject = async () => {
    if (!projForm.title || !profile) return
    const newItem: ProjectItem = {
      id: projForm.id || `proj-${Date.now()}`,
      title: projForm.title,
      description: projForm.description || '',
      url: projForm.url || '',
      technologies: projForm.technologies || [],
    }
    const nextProjects = projForm.id
      ? profile.projects.map((p) => (p.id === projForm.id ? newItem : p))
      : [...profile.projects, newItem]
    const nextProfile = { ...profile, projects: nextProjects }
    setProfile(nextProfile)
    setIsProjModalOpen(false)
    setProjForm({ technologies: [] })
    await persistProfile(nextProfile, 'Project saved!')
  }

  // Certification Helpers
  const handleSaveCertification = async () => {
    if (!certForm.name || !profile) return
    const newItem: CertificationItem = {
      id: certForm.id || `cert-${Date.now()}`,
      name: certForm.name,
      issuer: certForm.issuer || '',
      issue_date: certForm.issue_date || '',
      credential_url: certForm.credential_url || '',
    }
    const nextCerts = certForm.id
      ? profile.certifications.map((c) => (c.id === certForm.id ? newItem : c))
      : [...profile.certifications, newItem]
    const nextProfile = { ...profile, certifications: nextCerts }
    setProfile(nextProfile)
    setIsCertModalOpen(false)
    setCertForm({})
    await persistProfile(nextProfile, 'Certification saved!')
  }

  const completion = calculateProfileCompletion(profile)

  const tabs = [
    { id: 'basic', label: 'Basic Info', icon: <User className="h-4 w-4" /> },
    { id: 'skills', label: 'Skills & Experience', icon: <Briefcase className="h-4 w-4" /> },
    { id: 'education', label: 'Education', icon: <GraduationCap className="h-4 w-4" /> },
    { id: 'projects', label: 'Projects & Certs', icon: <Code className="h-4 w-4" /> },
    { id: 'social', label: 'Links & Socials', icon: <Globe className="h-4 w-4" /> },
    { id: 'preferences', label: 'Preferences', icon: <Sliders className="h-4 w-4" /> },
  ]

  if (!profile) return null

  return (
    <SeekerLayout>
      <div className="space-y-6 fade-in max-w-5xl mx-auto">
        {/* Header with Avatar and Completion */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="relative group">
              <Avatar
                src={profile.avatar_url}
                fallback={profile.full_name}
                size="xl"
                className="ring-4 ring-slate-100"
              />
              <label
                htmlFor="avatar-upload"
                className="absolute inset-0 bg-slate-900/40 rounded-full opacity-0 group-hover:opacity-100 flex items-center justify-center text-white cursor-pointer transition-opacity"
              >
                <Camera className="h-5 w-5" />
                <input
                  id="avatar-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div>
              <h1 className="text-xl font-bold text-slate-900">{profile.full_name}</h1>
              <p className="text-xs text-slate-500">{profile.headline || 'Add a professional headline'}</p>
              <div className="flex items-center gap-2 mt-2">
                <Badge variant="primary" size="sm">
                  Candidate Profile
                </Badge>
                {profile.location && <span className="text-xs text-slate-400">• {profile.location}</span>}
              </div>
            </div>
          </div>

          <div className="w-full md:w-64 space-y-2">
            <div className="flex justify-between text-xs font-semibold text-slate-700">
              <span>Profile Strength</span>
              <span className="text-blue-600">{completion}%</span>
            </div>
            <Progress value={completion} size="sm" variant="primary" />
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="bg-white p-2 rounded-xl border border-slate-200/80 shadow-xs">
          <Tabs tabs={tabs} activeTab={activeTab} onChange={(id) => setActiveTab(id)} variant="segmented" />
        </div>

        {/* Tab Contents */}
        <Card>
          <CardContent className="p-6 md:p-8">
            <form onSubmit={handleSave} className="space-y-6">
              {/* TAB 1: BASIC INFO */}
              {activeTab === 'basic' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      label="Full Name"
                      value={profile.full_name || ''}
                      onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                      required
                    />
                    <Input
                      label="Current Title / Role"
                      placeholder="e.g. Senior Frontend Engineer"
                      value={profile.current_title || ''}
                      onChange={(e) => setProfile({ ...profile, current_title: e.target.value })}
                    />
                  </div>

                  <Input
                    label="Professional Headline"
                    placeholder="e.g. React & TypeScript Developer | Open Source Contributor"
                    value={profile.headline || ''}
                    onChange={(e) => setProfile({ ...profile, headline: e.target.value })}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      label="Phone Number"
                      placeholder="+1 (555) 000-0000"
                      value={profile.phone || ''}
                      onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                    />
                    <Input
                      label="Location (City, Country)"
                      placeholder="e.g. San Francisco, United States"
                      value={profile.location || ''}
                      onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                    />
                  </div>

                  <Textarea
                    label="Summary / Bio"
                    placeholder="Write a brief professional summary detailing your core competencies, domains of interest, and career trajectory..."
                    rows={4}
                    value={profile.bio || ''}
                    onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                  />
                </div>
              )}

              {/* TAB 2: SKILLS & EXPERIENCE */}
              {activeTab === 'skills' && (
                <div className="space-y-8">
                  {/* Skills Section */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-slate-900">Core Skills & Tech Stack</h3>
                    <div className="flex gap-2">
                      <Input
                        placeholder="Type a skill and press Enter (e.g. Python, Docker, Next.js)"
                        value={skillInput}
                        onChange={(e) => setSkillInput(e.target.value)}
                        onKeyDown={handleAddSkill}
                      />
                      <Button type="button" variant="outline" onClick={handleAddSkill}>
                        Add
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-2">
                      {profile.skills.map((skill) => (
                        <Badge
                          key={skill}
                          variant="primary"
                          size="md"
                          onRemove={() => handleRemoveSkill(skill)}
                        >
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {/* Work Experience Section */}
                  <div className="space-y-4 pt-6 border-t border-slate-100">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-900">Work Experience</h3>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        leftIcon={<Plus className="h-4 w-4" />}
                        onClick={() => {
                          setExpForm({})
                          setIsExpModalOpen(true)
                        }}
                      >
                        Add Position
                      </Button>
                    </div>

                    <div className="space-y-3">
                      {profile.experience.map((exp) => (
                        <div
                          key={exp.id}
                          className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 flex justify-between gap-4"
                        >
                          <div>
                            <h4 className="text-sm font-bold text-slate-900">{exp.position}</h4>
                            <p className="text-xs font-semibold text-slate-600">{exp.company}</p>
                            <span className="text-[11px] text-slate-400 block mt-1">
                              {exp.start_date} — {exp.end_date || 'Present'} {exp.location && `• ${exp.location}`}
                            </span>
                            {exp.description && (
                              <p className="text-xs text-slate-600 mt-2 leading-relaxed whitespace-pre-line">
                                {exp.description}
                              </p>
                            )}
                          </div>
                          <div className="flex items-start gap-1">
                            <button
                              type="button"
                              aria-label="Edit position"
                              onClick={() => {
                                setExpForm(exp)
                                setIsExpModalOpen(true)
                              }}
                              className="text-slate-400 hover:text-blue-600 p-1"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              aria-label="Delete position"
                              onClick={() => {
                                const nextProfile = {
                                  ...profile,
                                  experience: profile.experience.filter((e) => e.id !== exp.id),
                                }
                                setProfile(nextProfile)
                                persistProfile(nextProfile, 'Work experience removed!')
                              }}
                              className="text-slate-400 hover:text-rose-600 p-1"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: EDUCATION */}
              {activeTab === 'education' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">Education History</h3>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      leftIcon={<Plus className="h-4 w-4" />}
                      onClick={() => {
                        setEduForm({})
                        setIsEduModalOpen(true)
                      }}
                    >
                      Add Degree
                    </Button>
                  </div>

                  <div className="space-y-3">
                    {profile.education.map((edu) => (
                      <div
                        key={edu.id}
                        className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 flex justify-between gap-4"
                      >
                        <div>
                          <h4 className="text-sm font-bold text-slate-900">{edu.institution}</h4>
                          <p className="text-xs font-semibold text-slate-600">
                            {edu.degree} in {edu.field_of_study}
                          </p>
                          <span className="text-[11px] text-slate-400 block mt-1">
                            {edu.start_year} — {edu.end_year || 'Present'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setProfile({
                              ...profile,
                              education: profile.education.filter((e) => e.id !== edu.id),
                            })
                          }
                          className="text-slate-400 hover:text-rose-600 p-1"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 4: PROJECTS & CERTIFICATIONS */}
              {activeTab === 'projects' && (
                <div className="space-y-8">
                  {/* Projects */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-900">Featured Projects</h3>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        leftIcon={<Plus className="h-4 w-4" />}
                        onClick={() => {
                          setProjForm({ technologies: [] })
                          setIsProjModalOpen(true)
                        }}
                      >
                        Add Project
                      </Button>
                    </div>

                    <div className="space-y-3">
                      {profile.projects.map((proj) => (
                        <div
                          key={proj.id}
                          className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 flex justify-between gap-4"
                        >
                          <div>
                            <h4 className="text-sm font-bold text-slate-900">{proj.title}</h4>
                            {proj.url && (
                              <a
                                href={proj.url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs text-blue-600 hover:underline block mt-0.5"
                              >
                                {proj.url}
                              </a>
                            )}
                            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                              {proj.description}
                            </p>
                            {proj.technologies && proj.technologies.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-2">
                                {proj.technologies.map((t, idx) => (
                                  <span
                                    key={idx}
                                    className="text-[10px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded"
                                  >
                                    {t}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setProfile({
                                ...profile,
                                projects: profile.projects.filter((p) => p.id !== proj.id),
                              })
                            }
                            className="text-slate-400 hover:text-rose-600 p-1"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Certifications */}
                  <div className="space-y-4 pt-6 border-t border-slate-100">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-900">Certifications</h3>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        leftIcon={<Plus className="h-4 w-4" />}
                        onClick={() => {
                          setCertForm({})
                          setIsCertModalOpen(true)
                        }}
                      >
                        Add Certification
                      </Button>
                    </div>

                    <div className="space-y-3">
                      {profile.certifications.map((cert) => (
                        <div
                          key={cert.id}
                          className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 flex justify-between gap-4"
                        >
                          <div>
                            <h4 className="text-sm font-bold text-slate-900">{cert.name}</h4>
                            <p className="text-xs font-semibold text-slate-600">{cert.issuer}</p>
                            <span className="text-[11px] text-slate-400 block mt-1">
                              Issued {cert.issue_date}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setProfile({
                                ...profile,
                                certifications: profile.certifications.filter((c) => c.id !== cert.id),
                              })
                            }
                            className="text-slate-400 hover:text-rose-600 p-1"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: LINKS & SOCIALS */}
              {activeTab === 'social' && (
                <div className="space-y-4">
                  <Input
                    label="LinkedIn Profile"
                    placeholder="https://linkedin.com/in/username"
                    value={profile.linkedin_url || ''}
                    onChange={(e) => setProfile({ ...profile, linkedin_url: e.target.value })}
                  />
                  <Input
                    label="GitHub Profile"
                    placeholder="https://github.com/username"
                    value={profile.github_url || ''}
                    onChange={(e) => setProfile({ ...profile, github_url: e.target.value })}
                  />
                  <Input
                    label="Portfolio / Personal Website"
                    placeholder="https://yourdomain.com"
                    value={profile.portfolio_url || ''}
                    onChange={(e) => setProfile({ ...profile, portfolio_url: e.target.value })}
                  />
                </div>
              )}

              {/* TAB 6: PREFERENCES */}
              {activeTab === 'preferences' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      label="Expected Salary Min ($/yr)"
                      type="number"
                      placeholder="90000"
                      value={profile.expected_salary_min || ''}
                      onChange={(e) =>
                        setProfile({
                          ...profile,
                          expected_salary_min: e.target.value ? Number(e.target.value) : undefined,
                        })
                      }
                    />
                    <Input
                      label="Expected Salary Max ($/yr)"
                      type="number"
                      placeholder="130000"
                      value={profile.expected_salary_max || ''}
                      onChange={(e) =>
                        setProfile({
                          ...profile,
                          expected_salary_max: e.target.value ? Number(e.target.value) : undefined,
                        })
                      }
                    />
                  </div>
                </div>
              )}

              {/* Save Changes Floating Action Bar */}
              <div className="pt-6 border-t border-slate-100 flex justify-end">
                <Button type="submit" isLoading={isSaving} leftIcon={<CheckCircle2 className="h-4 w-4" />}>
                  Save All Changes
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Education Modal */}
        <Modal
          isOpen={isEduModalOpen}
          onClose={() => setIsEduModalOpen(false)}
          title="Add Education"
        >
          <div className="space-y-4">
            <Input
              label="Institution / University"
              placeholder="e.g. Stanford University"
              value={eduForm.institution || ''}
              onChange={(e) => setEduForm({ ...eduForm, institution: e.target.value })}
              required
            />
            <Input
              label="Degree"
              placeholder="e.g. Bachelor of Science"
              value={eduForm.degree || ''}
              onChange={(e) => setEduForm({ ...eduForm, degree: e.target.value })}
              required
            />
            <Input
              label="Field of Study / Major"
              placeholder="e.g. Computer Science"
              value={eduForm.field_of_study || ''}
              onChange={(e) => setEduForm({ ...eduForm, field_of_study: e.target.value })}
            />
            <div className="grid grid-cols-2 gap-2">
              <Input
                label="Start Year"
                placeholder="2018"
                value={eduForm.start_year || ''}
                onChange={(e) => setEduForm({ ...eduForm, start_year: e.target.value })}
              />
              <Input
                label="End Year"
                placeholder="2022"
                value={eduForm.end_year || ''}
                onChange={(e) => setEduForm({ ...eduForm, end_year: e.target.value })}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setIsEduModalOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSaveEducation}>Save</Button>
            </div>
          </div>
        </Modal>

        {/* Experience Modal */}
        <Modal
          isOpen={isExpModalOpen}
          onClose={() => setIsExpModalOpen(false)}
          title={expForm.id ? 'Edit Work Experience' : 'Add Work Experience'}
        >
          <div className="space-y-4">
            <Input
              label="Company Name"
              placeholder="e.g. Stripe, Google, Acme"
              value={expForm.company || ''}
              onChange={(e) => setExpForm({ ...expForm, company: e.target.value })}
              required
            />
            <Input
              label="Position / Role"
              placeholder="e.g. Software Engineer"
              value={expForm.position || ''}
              onChange={(e) => setExpForm({ ...expForm, position: e.target.value })}
              required
            />
            <div className="grid grid-cols-2 gap-2">
              <Input
                label="Start Date"
                placeholder="Jan 2021"
                value={expForm.start_date || ''}
                onChange={(e) => setExpForm({ ...expForm, start_date: e.target.value })}
              />
              <Input
                label="End Date"
                placeholder="Present"
                value={expForm.end_date || ''}
                onChange={(e) => setExpForm({ ...expForm, end_date: e.target.value })}
              />
            </div>
            <Textarea
              label="Responsibilities & Impact"
              placeholder="Highlight technical contributions, architecture decisions, and measured outcomes..."
              rows={4}
              value={expForm.description || ''}
              onChange={(e) => setExpForm({ ...expForm, description: e.target.value })}
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setIsExpModalOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSaveExperience}>Save Position</Button>
            </div>
          </div>
        </Modal>

        {/* Project Modal */}
        <Modal
          isOpen={isProjModalOpen}
          onClose={() => setIsProjModalOpen(false)}
          title="Add Featured Project"
        >
          <div className="space-y-4">
            <Input
              label="Project Title"
              placeholder="e.g. Distributed Task Orchestrator"
              value={projForm.title || ''}
              onChange={(e) => setProjForm({ ...projForm, title: e.target.value })}
              required
            />
            <Input
              label="Repository or Live URL"
              placeholder="https://github.com/user/project"
              value={projForm.url || ''}
              onChange={(e) => setProjForm({ ...projForm, url: e.target.value })}
            />
            <Textarea
              label="Description"
              placeholder="Describe what problem this solves and key technologies utilized..."
              rows={3}
              value={projForm.description || ''}
              onChange={(e) => setProjForm({ ...projForm, description: e.target.value })}
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setIsProjModalOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSaveProject}>Save Project</Button>
            </div>
          </div>
        </Modal>

        {/* Certification Modal */}
        <Modal
          isOpen={isCertModalOpen}
          onClose={() => setIsCertModalOpen(false)}
          title="Add Certification"
        >
          <div className="space-y-4">
            <Input
              label="Certification Name"
              placeholder="e.g. AWS Certified Solutions Architect"
              value={certForm.name || ''}
              onChange={(e) => setCertForm({ ...certForm, name: e.target.value })}
              required
            />
            <Input
              label="Issuing Organization"
              placeholder="e.g. Amazon Web Services"
              value={certForm.issuer || ''}
              onChange={(e) => setCertForm({ ...certForm, issuer: e.target.value })}
            />
            <Input
              label="Issue Date"
              placeholder="e.g. March 2024"
              value={certForm.issue_date || ''}
              onChange={(e) => setCertForm({ ...certForm, issue_date: e.target.value })}
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setIsCertModalOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSaveCertification}>Save Certification</Button>
            </div>
          </div>
        </Modal>
      </div>
    </SeekerLayout>
  )
}

export default Profile
