import React from 'react'
import { ResumeAnalysis } from '@/types'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Progress } from '@/components/ui/Progress'
import {
  Printer,
  CheckCircle2,
  AlertCircle,
  Lightbulb,
  AlertTriangle,
  Award,
  Layers,
  KeyRound,
  FileCheck,
} from 'lucide-react'
import { cn, getScoreColor } from '@/lib/utils'

export interface ScoreBreakdownProps {
  analysis: ResumeAnalysis
  className?: string
}

export const ScoreBreakdown: React.FC<ScoreBreakdownProps> = ({ analysis, className }) => {
  const {
    total_score = 0,
    skills_score = 0,
    keyword_score = 0,
    experience_score = 0,
    education_score = 0,
    projects_score = 0,
    structure_score = 0,
    matching_skills = [],
    missing_required_skills = [],
    missing_preferred_skills = [],
    matching_keywords = [],
    missing_keywords = [],
    formatting_warnings = [],
    suggestions = [],
  } = analysis

  // SVG Arc calculation for circle
  const radius = 70
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (total_score / 100) * circumference

  const getScoreBadgeColor = (score: number) => {
    if (score >= 80) return 'text-emerald-600 bg-emerald-50 border-emerald-200'
    if (score >= 60) return 'text-amber-600 bg-amber-50 border-amber-200'
    return 'text-rose-600 bg-rose-50 border-rose-200'
  }

  const getStrokeColor = (score: number) => {
    if (score >= 80) return '#10B981'
    if (score >= 60) return '#F59E0B'
    return '#EF4444'
  }

  const handlePrint = () => {
    window.print()
  }

  const scoreComponents = [
    { label: 'Technical Skills Match', score: skills_score, icon: Award },
    { label: 'Keyword Optimization', score: keyword_score, icon: KeyRound },
    { label: 'Experience Alignment', score: experience_score, icon: Layers },
    { label: 'Education & Certifications', score: education_score, icon: FileCheck },
    { label: 'Project Relevance', score: projects_score, icon: Lightbulb },
    { label: 'Document Structure & ATS Flow', score: structure_score, icon: CheckCircle2 },
  ]

  return (
    <div className={cn('space-y-8 print:p-0', className)}>
      {/* Top Header Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm print:shadow-none print:border-none">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          {/* Circular SVG Gauge */}
          <div className="flex flex-col items-center">
            <div className="relative flex items-center justify-center">
              <svg className="w-44 h-44 transform -rotate-90">
                <circle
                  cx="88"
                  cy="88"
                  r={radius}
                  stroke="#F1F5F9"
                  strokeWidth="12"
                  fill="transparent"
                />
                <circle
                  cx="88"
                  cy="88"
                  r={radius}
                  stroke={getStrokeColor(total_score)}
                  strokeWidth="12"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  fill="transparent"
                  className="score-arc transition-all duration-1000 ease-out"
                />
              </svg>
              <div className="absolute flex flex-col items-center text-center">
                <span className={cn('text-4xl font-extrabold tracking-tight', getScoreColor(total_score))}>
                  {total_score}
                </span>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  out of 100
                </span>
              </div>
            </div>

            <div className="mt-2 text-center">
              <span
                className={cn(
                  'inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border',
                  getScoreBadgeColor(total_score)
                )}
              >
                {total_score >= 80
                  ? 'Strong ATS Match'
                  : total_score >= 60
                  ? 'Moderate Compatibility'
                  : 'Needs Optimization'}
              </span>
            </div>
          </div>

          {/* Overall Summary & Action */}
          <div className="flex-1 space-y-4 text-center md:text-left">
            <div>
              <h3 className="text-xl font-bold text-slate-900">ATS Resume Compatibility Score</h3>
              <p className="mt-1 text-sm text-slate-500 leading-relaxed">
                Calculated by analyzing vocabulary relevance, skill hierarchy, semantic keywords, and structural readability against hiring standards.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[11px] font-medium text-slate-400 block">Matched Skills</span>
                <span className="text-lg font-bold text-emerald-600">{matching_skills.length}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[11px] font-medium text-slate-400 block">Missing Skills</span>
                <span className="text-lg font-bold text-rose-600">
                  {missing_required_skills.length + missing_preferred_skills.length}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[11px] font-medium text-slate-400 block">Action Items</span>
                <span className="text-lg font-bold text-blue-600">{suggestions.length}</span>
              </div>
            </div>

            <div className="pt-2 flex justify-center md:justify-start">
              <Button
                variant="outline"
                size="sm"
                onClick={handlePrint}
                leftIcon={<Printer className="h-4 w-4" />}
                className="print:hidden"
              >
                Download / Print Report
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Component Breakdown Bars */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
        <h4 className="text-base font-bold text-slate-900 mb-6">Component Breakdown</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {scoreComponents.map((item, idx) => {
            const Icon = item.icon
            return (
              <div key={idx} className="space-y-2 p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-slate-400" />
                    {item.label}
                  </span>
                  <span className={cn('font-bold', getScoreColor(item.score))}>{item.score}%</span>
                </div>
                <Progress
                  value={item.score}
                  size="sm"
                  variant={item.score >= 80 ? 'success' : item.score >= 60 ? 'warning' : 'danger'}
                />
              </div>
            )
          })}
        </div>
      </div>

      {/* Skills Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Matching Skills */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-emerald-700 font-semibold text-sm">
            <CheckCircle2 className="h-4 w-4" />
            <h5>Matching Skills ({matching_skills.length})</h5>
          </div>
          {matching_skills.length > 0 ? (
            <div className="flex flex-wrap gap-2 pt-1">
              {matching_skills.map((skill, i) => (
                <Badge key={i} variant="success">
                  ✓ {skill}
                </Badge>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic">No exact skill matches identified.</p>
          )}
        </div>

        {/* Missing Required & Preferred Skills */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-rose-700 font-semibold text-sm">
            <AlertCircle className="h-4 w-4" />
            <h5>Missing Skills ({missing_required_skills.length + missing_preferred_skills.length})</h5>
          </div>
          <div className="space-y-3 pt-1">
            {missing_required_skills.length > 0 && (
              <div>
                <p className="text-[11px] font-semibold uppercase text-rose-800 mb-1.5">Required Skills:</p>
                <div className="flex flex-wrap gap-2">
                  {missing_required_skills.map((skill, i) => (
                    <Badge key={i} variant="danger">
                      + {skill}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            {missing_preferred_skills.length > 0 && (
              <div>
                <p className="text-[11px] font-semibold uppercase text-amber-800 mb-1.5">Preferred / Bonus:</p>
                <div className="flex flex-wrap gap-2">
                  {missing_preferred_skills.map((skill, i) => (
                    <Badge key={i} variant="warning">
                      + {skill}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            {missing_required_skills.length === 0 && missing_preferred_skills.length === 0 && (
              <p className="text-xs text-emerald-600 font-medium">All target skills are covered!</p>
            )}
          </div>
        </div>
      </div>

      {/* Keywords Alignment */}
      {(matching_keywords.length > 0 || missing_keywords.length > 0) && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h4 className="text-sm font-bold text-slate-900">Industry & Role Keywords Analysis</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-semibold text-slate-600 mb-2">Detected Keywords:</p>
              <div className="flex flex-wrap gap-1.5">
                {matching_keywords.map((kw, idx) => (
                  <span key={idx} className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-xs">
                    {kw}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-600 mb-2">Recommended Keywords to Include:</p>
              <div className="flex flex-wrap gap-1.5">
                {missing_keywords.map((kw, idx) => (
                  <span key={idx} className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs border border-dashed border-slate-300">
                    {kw}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Formatting Warnings */}
      {formatting_warnings.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6 space-y-3">
          <div className="flex items-center gap-2 text-amber-900 font-semibold text-sm">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <h5>ATS Formatting Warnings</h5>
          </div>
          <ul className="space-y-1.5 text-xs text-amber-800 list-disc list-inside">
            {formatting_warnings.map((warn, idx) => (
              <li key={idx}>{warn}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Recommendations & Actionable Suggestions */}
      {suggestions.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-base">
            <Lightbulb className="h-5 w-5 text-amber-500" />
            <h4>Personalized Recommendations for Score Improvement</h4>
          </div>
          <div className="space-y-3">
            {suggestions.map((sug, idx) => {
              const priorityVariant =
                sug.priority === 'high' ? 'danger' : sug.priority === 'medium' ? 'warning' : 'primary'
              return (
                <div
                  key={idx}
                  className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-100 bg-slate-50/50"
                >
                  <Badge variant={priorityVariant} size="sm" className="mt-0.5 uppercase tracking-wide">
                    {sug.priority}
                  </Badge>
                  <div className="flex-1">
                    <span className="text-xs font-semibold text-slate-800 mr-2">{sug.category}:</span>
                    <span className="text-xs text-slate-600 leading-relaxed">{sug.text}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

export default ScoreBreakdown
