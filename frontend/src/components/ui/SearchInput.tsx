import React, { useState, useEffect, useRef } from 'react'
import { Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useDebounce } from '@/hooks/useDebounce'

export interface SearchInputProps {
  value?: string
  onChange: (value: string) => void
  placeholder?: string
  debounceMs?: number
  className?: string
  autoFocus?: boolean
}

export const SearchInput: React.FC<SearchInputProps> = ({
  value: controlledValue = '',
  onChange,
  placeholder = 'Search by keyword, skill, title...',
  debounceMs = 300,
  className,
  autoFocus = false,
}) => {
  const [searchTerm, setSearchTerm] = useState(controlledValue)
  const debouncedTerm = useDebounce(searchTerm, debounceMs)
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  useEffect(() => {
    setSearchTerm(controlledValue)
  }, [controlledValue])

  useEffect(() => {
    // Only notify parent when debounced value actually differs from controlledValue
    // to prevent infinite re-fetch loops when parent passes an inline onChange callback.
    if (debouncedTerm !== controlledValue) {
      onChangeRef.current(debouncedTerm)
    }
  }, [debouncedTerm, controlledValue])

  const handleClear = () => {
    setSearchTerm('')
    onChangeRef.current('')
  }

  return (
    <div className={cn('relative flex items-center w-full', className)}>
      <Search className="absolute left-3.5 h-4 w-4 text-slate-400 pointer-events-none" />
      <input
        type="text"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
      />
      {searchTerm && (
        <button
          type="button"
          onClick={handleClear}
          className="absolute right-2.5 p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          aria-label="Clear search"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  )
}

export default SearchInput
