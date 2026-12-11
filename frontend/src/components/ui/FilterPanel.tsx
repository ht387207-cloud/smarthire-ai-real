import React, { useState } from 'react'
import { Filter, X, ChevronDown, ChevronUp, RotateCcw } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from './Button'

export interface FilterPanelProps {
  title?: string
  children: React.ReactNode
  onReset?: () => void
  onApply?: () => void
  hasActiveFilters?: boolean
  className?: string
  isCollapsible?: boolean
}

export const FilterPanel: React.FC<FilterPanelProps> = ({
  title = 'Filters',
  children,
  onReset,
  onApply,
  hasActiveFilters = false,
  className,
  isCollapsible = false,
}) => {
  const [isOpen, setIsOpen] = useState(true)

  return (
    <div
      className={cn(
        'rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm space-y-5',
        className
      )}
    >
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-[#1E3A5F]" />
          <h3 className="font-semibold text-slate-900 text-sm">{title}</h3>
          {hasActiveFilters && (
            <span className="h-2 w-2 rounded-full bg-blue-600" />
          )}
        </div>
        <div className="flex items-center gap-2">
          {hasActiveFilters && onReset && (
            <button
              type="button"
              onClick={onReset}
              className="text-xs text-blue-600 hover:text-blue-800 flex items-center gap-1 font-medium transition-colors"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset</span>
            </button>
          )}
          {isCollapsible && (
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              className="text-slate-400 hover:text-slate-600 p-1"
            >
              {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
          )}
        </div>
      </div>

      {isOpen && (
        <div className="space-y-5">
          {children}

          {(onApply || onReset) && (
            <div className="pt-2 flex flex-col gap-2 border-t border-slate-100">
              {onApply && (
                <Button size="sm" onClick={onApply} className="w-full">
                  Apply Filters
                </Button>
              )}
              {onReset && (
                <Button size="sm" variant="ghost" onClick={onReset} className="w-full text-slate-600">
                  Clear All
                </Button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export interface FilterSectionProps {
  title: string
  children: React.ReactNode
  defaultOpen?: boolean
}

export const FilterSection: React.FC<FilterSectionProps> = ({
  title,
  children,
  defaultOpen = true,
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen)

  return (
    <div className="border-b border-slate-100 pb-4 last:border-0 last:pb-0">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-700 py-1 hover:text-slate-900"
      >
        <span>{title}</span>
        {isOpen ? <ChevronUp className="h-3.5 w-3.5 text-slate-400" /> : <ChevronDown className="h-3.5 w-3.5 text-slate-400" />}
      </button>
      {isOpen && <div className="mt-3 space-y-2">{children}</div>}
    </div>
  )
}

export default FilterPanel
