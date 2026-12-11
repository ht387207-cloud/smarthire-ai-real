import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createJob } from '@/api/jobs'
import { Job } from '@/types'
import { RecruiterLayout } from '@/components/layout/RecruiterLayout'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Select } from '@/components/ui/Select'
import { Badge } from '@/components/ui/Badge'
import {
  EXPERIENCE_LEVELS,
  WORK_MODES,
  EMPLOYMENT_TYPES,
} from '@/lib/constants'
import {
  Briefcase,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Plus,
  Send,
  FileText,
  MapPin,
  DollarSign,
  Users,
} from 'lucide-react'
import toast from 'react-hot-toast'

export const PostJob: React.FC = () => {
  const navigate = useNavigate()
  const [step, setStep] = useState<number>(1)
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)

  // Form State
  const [formData, setFormData] = useState<Partial<Job>>({
    title: '',
    company_name: '',
    description: '',
    responsibilities: '',
    required_skills: [],
    preferred_skills: [],
    experience_level: 'mid',
    min_experience_years: 2,
    max_experience_years: 5,
    location: '',
    work_mode: 'remote',
    employment_type: 'full_time',
    salary_min: undefined,
    salary_max: undefined,
    salary_currency: 'USD',
    application_deadline: '',
    vacancies: 1,
    status: 'published',
  })

  // Skill tag inputs
  const [reqSkillInput, setReqSkillInput] = useState('')
  const [prefSkillInput, setPrefSkillInput] = useState('')

  const handleAddReqSkill = (e: React.KeyboardEvent | React.MouseEvent) => {
    if ('key' in e && e.key !== 'Enter') return
    e.preventDefault()
    if (!reqSkillInput.trim()) return

    const skills = formData.required_skills || []
    if (!skills.includes(reqSkillInput.trim())) {
      setFormData({ ...formData, required_skills: [...skills, reqSkillInput.trim()] })
    }
    setReqSkillInput('')
  }

  const handleRemoveReqSkill = (skill: string) => {
    setFormData({
      ...formData,
      required_skills: (formData.required_skills || []).filter((s) => s !== skill),
    })
  }

  const handleAddPrefSkill = (e: React.KeyboardEvent | React.MouseEvent) => {
    if ('key' in e && e.key !== 'Enter') return
    e.preventDefault()
    if (!prefSkillInput.trim()) return

    const skills = formData.preferred_skills || []
    if (!skills.includes(prefSkillInput.trim())) {
      setFormData({ ...formData, preferred_skills: [...skills, prefSkillInput.trim()] })
    }
    setPrefSkillInput('')
  }

  const handleRemovePrefSkill = (skill: string) => {
    setFormData({
      ...formData,
      preferred_skills: (formData.preferred_skills || []).filter((s) => s !== skill),
    })
  }

  const handleNextStep = () => {
    if (step === 1) {
      if (!formData.title?.trim() || !formData.company_name?.trim() || !formData.description?.trim()) {
        toast.error('Please fill in title, company name, and job description.')
        return
      }
    } else if (step === 2) {
      if (!formData.required_skills || formData.required_skills.length === 0) {
        toast.error('Please specify at least one required technical skill.')
        return
      }
    }
    setStep((prev) => Math.min(4, prev + 1))
  }

  const handlePrevStep = () => {
    setStep((prev) => Math.max(1, prev - 1))
  }

  const handleSubmit = async (publishStatus: 'published' | 'draft') => {
    setIsSubmitting(true)
    try {
      await createJob({
        ...formData,
        status: publishStatus,
      })
      toast.success(
        publishStatus === 'published'
          ? 'Job successfully published!'
          : 'Job saved as draft!'
      )
      navigate('/recruiter/manage-jobs')
    } catch (err: any) {
      toast.error(err.message || 'Failed to save job posting.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const steps = [
    { num: 1, label: 'Basic Info' },
    { num: 2, label: 'Requirements' },
    { num: 3, label: 'Logistics & Salary' },
    { num: 4, label: 'Preview & Submit' },
  ]

  return (
    <RecruiterLayout>
      <div className="space-y-8 fade-in max-w-4xl mx-auto">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Post a New Vacancy</h1>
          <p className="text-xs text-slate-500 mt-1">
            Define requirements and let SmartHire AI match your role with qualified candidates
          </p>
        </div>

        {/* Multi-Step Stepper Progress */}
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            {steps.map((s, idx) => (
              <React.Fragment key={s.num}>
                <div className="flex items-center gap-2">
                  <div
                    className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                      step >= s.num
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-100 text-slate-400 border border-slate-200'
                    }`}
                  >
                    {step > s.num ? <CheckCircle2 className="h-4 w-4" /> : s.num}
                  </div>
                  <span
                    className={`text-xs font-semibold hidden sm:inline ${
                      step >= s.num ? 'text-slate-900' : 'text-slate-400'
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
                {idx < steps.length - 1 && (
                  <div
                    className={`flex-1 h-0.5 mx-3 transition-colors ${
                      step > s.num ? 'bg-sky-500' : 'bg-slate-100'
                    }`}
                  />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* STEP 1: BASIC INFO */}
        {step === 1 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Step 1: Role Overview & Scope</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                label="Job Title"
                placeholder="e.g. Senior Frontend Engineer, Full Stack"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                required
              />

              <Input
                label="Hiring Organization / Company"
                placeholder="e.g. Acme Tech Solutions"
                value={formData.company_name}
                onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
                required
              />

              <Textarea
                label="Job Description"
                placeholder="Provide a comprehensive summary of the mission, technical stack, team culture, and day-to-day work..."
                rows={6}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                required
              />

              <Textarea
                label="Key Responsibilities"
                placeholder="List major duties, deliverable expectations, and architectural contributions..."
                rows={5}
                value={formData.responsibilities}
                onChange={(e) => setFormData({ ...formData, responsibilities: e.target.value })}
              />

              <div className="flex justify-end pt-4 border-t border-slate-100">
                <Button onClick={handleNextStep} rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Continue to Requirements
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* STEP 2: REQUIREMENTS */}
        {step === 2 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Step 2: Technical Skills & Experience</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Required Skills */}
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Required Skills (Mandatory for ATS match) <span className="text-rose-500">*</span>
                </label>
                <div className="flex gap-2">
                  <Input
                    placeholder="Type a skill & Enter (e.g. TypeScript, React, Docker)"
                    value={reqSkillInput}
                    onChange={(e) => setReqSkillInput(e.target.value)}
                    onKeyDown={handleAddReqSkill}
                  />
                  <Button type="button" variant="outline" onClick={handleAddReqSkill}>
                    Add
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  {formData.required_skills?.map((skill) => (
                    <Badge
                      key={skill}
                      variant="primary"
                      size="md"
                      onRemove={() => handleRemoveReqSkill(skill)}
                    >
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Preferred Skills */}
              <div className="space-y-2 pt-4 border-t border-slate-100">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Preferred / Nice-to-Have Skills
                </label>
                <div className="flex gap-2">
                  <Input
                    placeholder="Type a preferred skill & Enter (e.g. GraphQL, Kubernetes)"
                    value={prefSkillInput}
                    onChange={(e) => setPrefSkillInput(e.target.value)}
                    onKeyDown={handleAddPrefSkill}
                  />
                  <Button type="button" variant="outline" onClick={handleAddPrefSkill}>
                    Add
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  {formData.preferred_skills?.map((skill) => (
                    <Badge
                      key={skill}
                      variant="warning"
                      size="md"
                      onRemove={() => handleRemovePrefSkill(skill)}
                    >
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Experience Band */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
                <Select
                  label="Experience Level"
                  options={EXPERIENCE_LEVELS}
                  value={formData.experience_level || 'mid'}
                  onChange={(e) => setFormData({ ...formData, experience_level: e.target.value as any })}
                  placeholder=""
                />
                <Input
                  label="Min Years Experience"
                  type="number"
                  value={formData.min_experience_years || 0}
                  onChange={(e) => setFormData({ ...formData, min_experience_years: Number(e.target.value) })}
                />
                <Input
                  label="Max Years Experience"
                  type="number"
                  value={formData.max_experience_years || 5}
                  onChange={(e) => setFormData({ ...formData, max_experience_years: Number(e.target.value) })}
                />
              </div>

              <div className="flex justify-between pt-4 border-t border-slate-100">
                <Button variant="outline" onClick={handlePrevStep} leftIcon={<ArrowLeft className="h-4 w-4" />}>
                  Back
                </Button>
                <Button onClick={handleNextStep} rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Continue to Logistics
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* STEP 3: LOGISTICS & COMPENSATION */}
        {step === 3 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Step 3: Location, Work Mode & Compensation</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Select
                  label="Work Mode"
                  options={WORK_MODES}
                  value={formData.work_mode || 'remote'}
                  onChange={(e) => setFormData({ ...formData, work_mode: e.target.value as any })}
                  placeholder=""
                />
                <Select
                  label="Employment Type"
                  options={EMPLOYMENT_TYPES}
                  value={formData.employment_type || 'full_time'}
                  onChange={(e) => setFormData({ ...formData, employment_type: e.target.value as any })}
                  placeholder=""
                />
                <Input
                  label="Location"
                  placeholder="e.g. San Francisco, CA or Worldwide"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
                <Input
                  label="Salary Min ($/yr)"
                  type="number"
                  placeholder="100000"
                  value={formData.salary_min || ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      salary_min: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                />
                <Input
                  label="Salary Max ($/yr)"
                  type="number"
                  placeholder="140000"
                  value={formData.salary_max || ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      salary_max: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                />
                <Input
                  label="Vacancies"
                  type="number"
                  value={formData.vacancies || 1}
                  onChange={(e) => setFormData({ ...formData, vacancies: Number(e.target.value) })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
                <Input
                  label="Application Deadline (Optional)"
                  type="date"
                  value={formData.application_deadline || ''}
                  onChange={(e) => setFormData({ ...formData, application_deadline: e.target.value })}
                />
              </div>

              <div className="flex justify-between pt-4 border-t border-slate-100">
                <Button variant="outline" onClick={handlePrevStep} leftIcon={<ArrowLeft className="h-4 w-4" />}>
                  Back
                </Button>
                <Button onClick={handleNextStep} rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Preview Posting
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* STEP 4: PREVIEW & PUBLISH */}
        {step === 4 && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Listing Preview</CardTitle>
                  <span className="text-xs text-slate-400">Review all details before publishing</span>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">{formData.title}</h2>
                  <p className="text-sm font-semibold text-sky-600 mt-0.5">{formData.company_name}</p>
                  <div className="flex flex-wrap gap-4 text-xs text-slate-500 mt-2">
                    <span>{formData.location}</span>
                    <span>• {formData.work_mode}</span>
                    <span>• {formData.employment_type}</span>
                    <span>• {formData.vacancies} opening(s)</span>
                  </div>
                </div>

                <div className="p-4 bg-slate-50 rounded-xl space-y-2">
                  <h4 className="text-xs font-bold uppercase text-slate-700">Required Skills</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {formData.required_skills?.map((s) => (
                      <Badge key={s} variant="primary">
                        {s}
                      </Badge>
                    ))}
                  </div>
                </div>

                {formData.description && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase text-slate-700">Role Description</h4>
                    <p className="text-xs text-slate-600 whitespace-pre-line leading-relaxed">
                      {formData.description}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="flex justify-between items-center">
              <Button variant="outline" onClick={handlePrevStep} leftIcon={<ArrowLeft className="h-4 w-4" />}>
                Back to Edit
              </Button>

              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  onClick={() => handleSubmit('draft')}
                  isLoading={isSubmitting}
                >
                  Save as Draft
                </Button>
                <Button
                  onClick={() => handleSubmit('published')}
                  isLoading={isSubmitting}
                  rightIcon={<Send className="h-4 w-4" />}
                >
                  Publish Opening
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </RecruiterLayout>
  )
}

export default PostJob
