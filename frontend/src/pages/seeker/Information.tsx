import React, { useState } from 'react'
import { exportData, deleteAccount } from '@/api/profile'
import { SeekerLayout } from '@/components/layout/SeekerLayout'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import {
  HelpCircle,
  Download,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Shield,
  FileText,
  Sparkles,
  Lock,
} from 'lucide-react'
import toast from 'react-hot-toast'

interface AccordionItem {
  id: string
  title: string
  icon: React.ReactNode
  content: string
}

export const Information: React.FC = () => {
  const [openAccordions, setOpenAccordions] = useState<Record<string, boolean>>({
    'ats-scoring': true,
    recommendations: true,
  })

  const [isExporting, setIsExporting] = useState<boolean>(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState<boolean>(false)
  const [deletePassword, setDeletePassword] = useState<string>('')
  const [isDeleting, setIsDeleting] = useState<boolean>(false)

  const toggleAccordion = (id: string) => {
    setOpenAccordions((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const handleExportData = async () => {
    setIsExporting(true)
    try {
      const blob = await exportData()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `smarthire_user_archive_${Date.now()}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)
      toast.success('Your profile data archive has downloaded.')
    } catch (err: any) {
      toast.error(err.message || 'Data export failed.')
    } finally {
      setIsExporting(false)
    }
  }

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!deletePassword) {
      toast.error('Please enter your account password to confirm deletion.')
      return
    }

    setIsDeleting(true)
    try {
      await deleteAccount(deletePassword)
      toast.success('Account permanently deleted.')
      localStorage.clear()
      window.location.href = '/'
    } catch (err: any) {
      toast.error(err.message || 'Account deletion failed. Check password.')
    } finally {
      setIsDeleting(false)
    }
  }

  const sections: AccordionItem[] = [
    {
      id: 'ats-scoring',
      title: 'How ATS Resume Scoring Works',
      icon: <FileText className="h-4 w-4 text-blue-600" />,
      content:
        'Our Applicant Tracking System (ATS) evaluation scans your resume file through standard OCR text extraction and grammatical tokenization. It scores keyword density, presence of standard section headers (Experience, Education, Skills), reverse-chronological date order, and matches relevant technical verbs against target job postings. A score of 80+ denotes high ATS pass probability.',
    },
    {
      id: 'recommendations',
      title: 'AI Smart Job Matching Methodology',
      icon: <Sparkles className="h-4 w-4 text-sky-500" />,
      content:
        'Job recommendations compare your indexed profile skills, verified past roles, and stated preferences with employer job requisitions. We use vector embeddings to measure semantic similarity, ensuring that synonyms and adjacent technologies (e.g. Postgres and SQL, or React and Frontend Development) are evaluated intelligently.',
    },
    {
      id: 'validation',
      title: 'Resume Validation & Parsing Integrity',
      icon: <Shield className="h-4 w-4 text-emerald-500" />,
      content:
        'When you upload a PDF or DOCX file, our validator inspects document metadata, extractable word counts, and formatting anomalies. Files with nested graphical tables, non-standard symbols, or encrypted text layers may be flagged as needing attention to avoid automated ATS rejection.',
    },
    {
      id: 'privacy',
      title: 'Data Privacy & Candidate Security',
      icon: <Lock className="h-4 w-4 text-purple-500" />,
      content:
        'Your resumes and personal identity data are encrypted at rest and in transit. Your contact information is never sold to third parties or data brokers, and is shared with employers only when you submit an application to their published vacancy.',
    },
  ]

  return (
    <SeekerLayout>
      <div className="space-y-8 fade-in max-w-4xl mx-auto">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Platform Knowledge & Data Privacy
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Understanding automated ATS scoring, machine learning matching, and your privacy rights
          </p>
        </div>

        {/* Informational Accordions */}
        <div className="space-y-4">
          {sections.map((sec) => {
            const isOpen = openAccordions[sec.id]
            return (
              <Card key={sec.id} className="overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleAccordion(sec.id)}
                  className="w-full flex items-center justify-between p-5 text-left hover:bg-slate-50/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-slate-50 border border-slate-200">
                      {sec.icon}
                    </div>
                    <span className="text-sm font-bold text-slate-900">{sec.title}</span>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="h-4 w-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-slate-400" />
                  )}
                </button>
                {isOpen && (
                  <CardContent className="px-5 pb-5 pt-0 text-xs text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                    {sec.content}
                  </CardContent>
                )}
              </Card>
            )
          })}
        </div>

        {/* Data Ownership & Export */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Download className="h-4 w-4 text-blue-600" />
              Your Data Archive
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs text-slate-500 leading-relaxed">
              Under our data portability guarantee, you can download a full archive of your profile details, application logs, and parsed resume analyses in structured JSON format at any time.
            </p>
            <div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportData}
                isLoading={isExporting}
                leftIcon={<Download className="h-4 w-4" />}
              >
                Download Data Archive
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Danger Zone: Account Deletion */}
        <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-6 space-y-4">
          <div className="flex items-center gap-2 text-rose-800 font-bold text-sm">
            <AlertTriangle className="h-5 w-5 text-rose-600" />
            <span>Danger Zone — Delete Account</span>
          </div>
          <p className="text-xs text-rose-700 leading-relaxed">
            Deleting your account permanently purges your submitted resumes, ATS evaluations, application history, and bookmarks. This action is irreversible.
          </p>
          <div>
            <Button
              variant="danger"
              size="sm"
              onClick={() => setIsDeleteModalOpen(true)}
            >
              Request Account Deletion
            </Button>
          </div>
        </div>

        {/* Account Deletion Confirmation Modal */}
        <Modal
          isOpen={isDeleteModalOpen}
          onClose={() => setIsDeleteModalOpen(false)}
          title="Confirm Account Deletion"
          description="Please confirm your password to permanently delete your account."
          maxWidth="sm"
        >
          <form onSubmit={handleDeleteAccount} className="space-y-4 mt-2">
            <Input
              label="Account Password"
              type="password"
              placeholder="••••••••"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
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
                Permanently Delete
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </SeekerLayout>
  )
}

export default Information
