import React from 'react'
import { Resume } from '@/types'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { FileText, CheckCircle, Download, Trash2, Calendar, Star } from 'lucide-react'
import { formatDate, getStatusColor, getStatusLabel } from '@/lib/utils'

export interface ResumeCardProps {
  resume: Resume
  onSetActive?: (id: string) => void
  onDelete?: (id: string) => void
  onDownload?: (id: string, filename: string) => void
  isSettingActive?: boolean
  isDeleting?: boolean
}

export const ResumeCard: React.FC<ResumeCardProps> = ({
  resume,
  onSetActive,
  onDelete,
  onDownload,
  isSettingActive = false,
  isDeleting = false,
}) => {
  return (
    <Card className="hover:border-slate-300 transition-all">
      <CardContent className="p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-semibold text-slate-900 truncate">
                  {resume.original_filename}
                </h4>
                {resume.is_active && (
                  <Badge variant="primary" size="sm" className="bg-blue-600 text-white">
                    Active
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-400 mt-1">
                <span className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {formatDate(resume.uploaded_at)}
                </span>
                <span>•</span>
                <span>{resume.word_count || 0} words</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${getStatusColor(
                resume.validation_status
              )}`}
            >
              {getStatusLabel(resume.validation_status)}
            </span>
          </div>
        </div>

        {/* Validation message */}
        {resume.validation_message && (
          <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
            {resume.validation_message}
          </p>
        )}

        {/* Detected sections */}
        {resume.detected_sections && resume.detected_sections.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {resume.detected_sections.map((sec, idx) => (
              <span
                key={idx}
                className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200"
              >
                {sec}
              </span>
            ))}
          </div>
        )}

        {/* Actions bar */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
          <div>
            {!resume.is_active && onSetActive && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onSetActive(resume.id)}
                isLoading={isSettingActive}
                leftIcon={<Star className="h-3.5 w-3.5 text-amber-500" />}
              >
                Set as Active
              </Button>
            )}
            {resume.is_active && (
              <span className="text-xs font-medium text-emerald-600 flex items-center gap-1">
                <CheckCircle className="h-3.5 w-3.5" /> Selected for Applications
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {onDownload && (
              <button
                type="button"
                onClick={() => onDownload(resume.id, resume.original_filename)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
                title="Download Resume"
              >
                <Download className="h-4 w-4" />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(resume.id)}
                disabled={isDeleting}
                className="p-1.5 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 transition-colors"
                title="Delete Resume"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default ResumeCard
