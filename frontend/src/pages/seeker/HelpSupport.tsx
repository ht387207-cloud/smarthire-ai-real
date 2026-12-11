import React, { useState } from 'react'
import { SeekerLayout } from '@/components/layout/SeekerLayout'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import {
  HelpCircle,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  FileCheck,
  Send,
  Mail,
  Sparkles,
} from 'lucide-react'
import toast from 'react-hot-toast'

export const HelpSupport: React.FC = () => {
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  const [contactName, setContactName] = useState('')
  const [contactEmail, setContactEmail] = useState('')
  const [contactMessage, setContactMessage] = useState('')
  const [isSending, setIsSending] = useState(false)

  const faqs = [
    {
      q: 'How does SmartHire AI calculate my ATS compatibility score?',
      a: 'The ATS engine extracts tokens, examines structural formatting, computes keyword density relative to the target job requisition, and evaluates qualification relevance across 6 key metrics.',
    },
    {
      q: 'Can I upload more than one resume?',
      a: 'Yes, you can upload multiple targeted resumes tailored to different job titles (e.g. Frontend vs Backend) and toggle which one is active as your primary submission document.',
    },
    {
      q: 'Are my contact details publicly visible?',
      a: 'No. Your phone number and email are securely protected and only provided to verified recruiters when you apply directly to their position.',
    },
    {
      q: 'What formats are supported for resume uploads?',
      a: 'We support standard Adobe PDF (.pdf) and Microsoft Word (.docx) documents up to 10MB in size.',
    },
    {
      q: 'How do I withdraw an application?',
      a: 'Go to "My Applications", locate the role in question, and click "Withdraw Application". The hiring manager will be notified automatically.',
    },
  ]

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setIsSending(true)
    setTimeout(() => {
      setIsSending(false)
      setContactName('')
      setContactEmail('')
      setContactMessage('')
      toast.success('Your message has been sent to support!')
    }, 800)
  }

  return (
    <SeekerLayout>
      <div className="space-y-8 fade-in max-w-4xl mx-auto">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Help & Support Center</h1>
          <p className="text-xs text-slate-500 mt-1">
            Frequently asked questions, platform usage guidance, and support inquiries
          </p>
        </div>

        {/* Quick Guide Card */}
        <div className="rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-indigo-50 p-6 space-y-3">
          <div className="flex items-center gap-2 text-blue-900 font-bold text-sm">
            <Sparkles className="h-4 w-4 text-blue-600" />
            <span>Getting Started Quick Guide</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-600 pt-1">
            <div className="p-3 bg-white/80 rounded-xl">
              <strong className="text-slate-800 block mb-1">1. Upload Resume</strong>
              Parse your skills and detect potential formatting warnings.
            </div>
            <div className="p-3 bg-white/80 rounded-xl">
              <strong className="text-slate-800 block mb-1">2. Run ATS Check</strong>
              Test your resume against job descriptions to discover missing keywords.
            </div>
            <div className="p-3 bg-white/80 rounded-xl">
              <strong className="text-slate-800 block mb-1">3. Apply & Track</strong>
              Submit one-click applications and view stage progression in real time.
            </div>
          </div>
        </div>

        {/* FAQ Accordion */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-blue-600" />
              Frequently Asked Questions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {faqs.map((faq, index) => {
              const isOpen = openFaq === index
              return (
                <div key={index} className="border border-slate-100 rounded-xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : index)}
                    className="w-full flex items-center justify-between p-4 text-left font-semibold text-xs text-slate-900 hover:bg-slate-50 transition-colors"
                  >
                    <span>{faq.q}</span>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 text-slate-400 shrink-0" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="p-4 pt-0 text-xs text-slate-600 leading-relaxed border-t border-slate-50">
                      {faq.a}
                    </div>
                  )}
                </div>
              )
            })}
          </CardContent>
        </Card>

        {/* Support Inquiry Contact Form */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-blue-600" />
              Contact SmartHire Support
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleContactSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Your Name"
                  placeholder="Jane Doe"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  required
                />
                <Input
                  label="Email Address"
                  type="email"
                  placeholder="jane@example.com"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  required
                />
              </div>
              <Textarea
                label="Message or Question"
                placeholder="Describe your question or issue in detail..."
                rows={4}
                value={contactMessage}
                onChange={(e) => setContactMessage(e.target.value)}
                required
              />
              <div className="flex justify-end pt-2">
                <Button
                  type="submit"
                  size="sm"
                  isLoading={isSending}
                  leftIcon={<Send className="h-3.5 w-3.5" />}
                >
                  Send Inquiry
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </SeekerLayout>
  )
}

export default HelpSupport
