import React, { useState, useCallback, useRef } from 'react'
import { useDropzone } from 'react-dropzone'
import { uploadResume, UploadResumeResponse } from '@/api/resumes'
import { ACCEPTED_FILE_TYPES, MAX_FILE_SIZE_BYTES, MAX_FILE_SIZE_MB } from '@/lib/constants'
import { Button } from '@/components/ui/Button'
import { Progress } from '@/components/ui/Progress'
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertCircle,
  XCircle,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react'
import { cn } from '@/lib/utils'

export interface ResumeUploadProps {
  onSuccess?: (response: UploadResumeResponse) => void
  className?: string
}

export const ResumeUpload: React.FC<ResumeUploadProps> = ({ onSuccess, className }) => {
  const [file, setFile] = useState<File | null>(null)
  const [isUploading, setIsUploading] = useState<boolean>(false)
  const [uploadProgress, setUploadProgress] = useState<number>(0)
  const [error, setError] = useState<string | null>(null)
  const [uploadResult, setUploadResult] = useState<UploadResumeResponse | null>(null)

  const onSuccessRef = useRef(onSuccess)
  onSuccessRef.current = onSuccess

  const handleUpload = useCallback(async (selectedFile: File) => {
    setIsUploading(true)
    setError(null)
    setUploadProgress(0)

    try {
      const response = await uploadResume(selectedFile, (progressEvent) => {
        if (progressEvent.total) {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total)
          setUploadProgress(percent)
        }
      })

      setUploadResult(response)
      if (onSuccessRef.current) {
        onSuccessRef.current(response)
      }
    } catch (err: any) {
      setError(err.message || 'Failed to upload and validate resume. Please try again.')
    } finally {
      setIsUploading(false)
    }
  }, [])

  const onDrop = useCallback(
    (acceptedFiles: File[], fileRejections: any[]) => {
      setError(null)
      setUploadResult(null)

      if (fileRejections && fileRejections.length > 0) {
        const rejection = fileRejections[0]
        if (rejection.errors[0]?.code === 'file-too-large') {
          setError(`File is too large. Maximum size is ${MAX_FILE_SIZE_MB}MB.`)
        } else if (rejection.errors[0]?.code === 'file-invalid-type') {
          setError('Invalid file type. Please upload a PDF (.pdf) or Word document (.docx).')
        } else {
          setError(rejection.errors[0]?.message || 'Invalid file uploaded.')
        }
        return
      }

      if (acceptedFiles.length > 0) {
        const selected = acceptedFiles[0]
        const ext = selected.name.split('.').pop()?.toLowerCase()
        if (ext !== 'pdf' && ext !== 'docx') {
          setError('Unsupported file format. Please upload a PDF (.pdf) or Word document (.docx).')
          return
        }
        setFile(selected)
        handleUpload(selected)
      }
    },
    [handleUpload]
  )

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED_FILE_TYPES,
    maxSize: MAX_FILE_SIZE_BYTES,
    multiple: false,
    disabled: isUploading,
  })

  const resetUpload = () => {
    setFile(null)
    setError(null)
    setUploadResult(null)
    setUploadProgress(0)
  }

  return (
    <div className={cn('w-full space-y-4', className)}>
      {!uploadResult && (
        <div
          {...getRootProps()}
          className={cn(
            'border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-200 select-none flex flex-col items-center justify-center',
            isDragActive
              ? 'border-blue-500 bg-blue-50/50 scale-[1.01]'
              : 'border-slate-300 hover:border-blue-400 hover:bg-slate-50/60 bg-white',
            isUploading && 'opacity-70 pointer-events-none'
          )}
        >
          <input {...getInputProps()} />
          <div className="h-14 w-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3.5 shadow-sm">
            <UploadCloud className="h-7 w-7" />
          </div>

          <p className="text-base font-semibold text-slate-800">
            {isDragActive ? 'Drop your resume file here...' : 'Upload your Resume / CV'}
          </p>
          <p className="text-xs text-slate-500 mt-1 max-w-sm">
            Drag and drop your file here, or click to browse. We will parse and validate sections automatically.
          </p>

          <div className="mt-4 flex items-center gap-2 text-[11px] font-medium text-slate-400 bg-slate-100 px-3 py-1 rounded-full">
            <span>Supported: PDF, DOCX</span>
            <span>•</span>
            <span>Max: {MAX_FILE_SIZE_MB}MB</span>
          </div>
        </div>
      )}

      {/* Uploading Progress */}
      {isUploading && (
        <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-blue-900">
            <span className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-blue-600" />
              Parsing & Validating {file?.name}...
            </span>
            <span>{uploadProgress}%</span>
          </div>
          <Progress value={uploadProgress} variant="primary" size="sm" />
          <p className="text-[11px] text-blue-700">
            Checking document structure, extractable text, contact info, and skill sections...
          </p>
        </div>
      )}

      {/* Validation Error Message */}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 flex items-start gap-3">
          <XCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-xs font-semibold text-rose-900">Upload or Validation Failed</p>
            <p className="text-xs text-rose-700 mt-0.5">{error}</p>
          </div>
          <Button size="sm" variant="outline" onClick={resetUpload} leftIcon={<RefreshCw className="h-3 w-3" />}>
            Try Again
          </Button>
        </div>
      )}

      {/* Validation Results State */}
      {uploadResult && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div
                className={cn(
                  'h-10 w-10 rounded-xl flex items-center justify-center font-bold text-white',
                  uploadResult.resume.is_validated ? 'bg-emerald-500' : 'bg-amber-500'
                )}
              >
                {uploadResult.resume.is_validated ? (
                  <CheckCircle2 className="h-6 w-6" />
                ) : (
                  <AlertTriangle className="h-6 w-6" />
                )}
              </div>
              <div>
                <h4 className="text-sm font-semibold text-slate-900">
                  {uploadResult.resume.original_filename}
                </h4>
                <p className="text-xs text-slate-500">
                  {uploadResult.resume.word_count} words extracted • Status: {uploadResult.resume.validation_status}
                </p>
              </div>
            </div>

            <Button size="sm" variant="ghost" onClick={resetUpload}>
              Upload Different File
            </Button>
          </div>

          <div
            className={cn(
              'p-3.5 rounded-lg text-xs leading-relaxed',
              uploadResult.resume.is_validated
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-100'
                : 'bg-amber-50 text-amber-800 border border-amber-100'
            )}
          >
            <span className="font-semibold block mb-0.5">
              {uploadResult.resume.is_validated
                ? 'Resume verified successfully!'
                : 'Validation Notice:'}
            </span>
            {uploadResult.resume.validation_message ||
              'Your document contains standard ATS formatting sections and was parsed without critical errors.'}
          </div>

          {/* Detected Sections */}
          {uploadResult.resume.detected_sections && uploadResult.resume.detected_sections.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-600 mb-2">Detected Sections:</p>
              <div className="flex flex-wrap gap-1.5">
                {uploadResult.resume.detected_sections.map((section, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200"
                  >
                    ✓ {section}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default ResumeUpload
