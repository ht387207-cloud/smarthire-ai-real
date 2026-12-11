import React, { useState, useEffect } from 'react'
import { getCompanyProfile, updateCompanyProfile, uploadAvatar } from '@/api/profile'
import { Company } from '@/types'
import { RecruiterLayout } from '@/components/layout/RecruiterLayout'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import { Building2, Globe, MapPin, Users, Camera, CheckCircle2 } from 'lucide-react'
import toast from 'react-hot-toast'

export const CompanyProfile: React.FC = () => {
  const [company, setCompany] = useState<Partial<Company>>({
    name: 'Acme Technologies',
    description: 'Pioneering next-generation cloud and developer tool solutions.',
    industry: 'Software & Technology',
    website: 'https://acme.tech',
    company_size: '50-200',
    location: 'San Francisco, CA',
  })
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    const fetchProfile = async () => {
      setIsLoading(true)
      try {
        const data = await getCompanyProfile()
        if (data) setCompany(data)
      } catch {
        // Fallback default
      } finally {
        setIsLoading(false)
      }
    }
    fetchProfile()
  }, [])

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      const res = await uploadAvatar(file)
      setCompany((prev) => ({ ...prev, logo_url: res.avatar_url }))
      toast.success('Company logo uploaded!')
    } catch {
      toast.error('Could not upload logo')
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    try {
      const updated = await updateCompanyProfile(company)
      setCompany(updated)
      toast.success('Company profile updated successfully!')
    } catch (err: any) {
      toast.error(err.message || 'Failed to save changes.')
    } finally {
      setIsSaving(false)
    }
  }

  const companySizes = [
    { value: '1-10', label: '1 - 10 employees (Startup)' },
    { value: '11-50', label: '11 - 50 employees' },
    { value: '51-200', label: '51 - 200 employees' },
    { value: '201-500', label: '201 - 500 employees' },
    { value: '500+', label: '500+ employees (Enterprise)' },
  ]

  return (
    <RecruiterLayout>
      <div className="space-y-6 fade-in max-w-4xl mx-auto">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Organization Profile</h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage your company details displayed on all published job listings
          </p>
        </div>

        <Card>
          <CardContent className="p-6 md:p-8">
            <form onSubmit={handleSave} className="space-y-6">
              {/* Logo & Header */}
              <div className="flex items-center gap-6 pb-6 border-b border-slate-100">
                <div className="relative group">
                  <div className="h-20 w-20 rounded-2xl bg-[#0F1E33] text-white flex items-center justify-center font-bold text-2xl overflow-hidden border border-slate-200 shadow-sm">
                    {company.logo_url ? (
                      <img
                        src={company.logo_url}
                        alt={company.name || 'Company'}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Building2 className="h-10 w-10 text-sky-400" />
                    )}
                  </div>
                  <label
                    htmlFor="logo-upload"
                    className="absolute inset-0 bg-slate-900/50 rounded-2xl opacity-0 group-hover:opacity-100 flex items-center justify-center text-white cursor-pointer transition-opacity"
                  >
                    <Camera className="h-5 w-5" />
                    <input
                      id="logo-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <div>
                  <h3 className="text-base font-bold text-slate-900">{company.name || 'Company'}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Click logo to upload organization brand asset (PNG, JPG, SVG)
                  </p>
                </div>
              </div>

              {/* Form Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Company Name"
                  placeholder="e.g. Acme Technologies Inc."
                  value={company.name || ''}
                  onChange={(e) => setCompany({ ...company, name: e.target.value })}
                  required
                />
                <Input
                  label="Industry"
                  placeholder="e.g. Artificial Intelligence / Cloud"
                  value={company.industry || ''}
                  onChange={(e) => setCompany({ ...company, industry: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input
                  label="Official Website"
                  placeholder="https://company.com"
                  value={company.website || ''}
                  onChange={(e) => setCompany({ ...company, website: e.target.value })}
                  leftIcon={<Globe className="h-4 w-4 text-slate-400" />}
                />
                <Input
                  label="Headquarters Location"
                  placeholder="San Francisco, CA"
                  value={company.location || ''}
                  onChange={(e) => setCompany({ ...company, location: e.target.value })}
                  leftIcon={<MapPin className="h-4 w-4 text-slate-400" />}
                />
                <Select
                  label="Company Size"
                  options={companySizes}
                  value={company.company_size || '51-200'}
                  onChange={(e) => setCompany({ ...company, company_size: e.target.value })}
                  placeholder=""
                />
              </div>

              <Textarea
                label="About the Organization"
                placeholder="Describe your company mission, product line, culture, and what makes your team unique..."
                rows={5}
                value={company.description || ''}
                onChange={(e) => setCompany({ ...company, description: e.target.value })}
                required
              />

              <div className="flex justify-end pt-4 border-t border-slate-100">
                <Button type="submit" isLoading={isSaving} leftIcon={<CheckCircle2 className="h-4 w-4" />}>
                  Save Organization Profile
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </RecruiterLayout>
  )
}

export default CompanyProfile
