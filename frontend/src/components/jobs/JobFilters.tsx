import React, { useState } from 'react'
import { JobFilterParams } from '@/types'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import { FilterPanel, FilterSection } from '@/components/ui/FilterPanel'
import { Badge } from '@/components/ui/Badge'
import { EXPERIENCE_LEVELS, WORK_MODES, EMPLOYMENT_TYPES } from '@/lib/constants'
import { Search, MapPin, DollarSign, Plus } from 'lucide-react'

export interface JobFiltersProps {
  filters: JobFilterParams
  onFilterChange: (newFilters: JobFilterParams) => void
  onReset: () => void
  className?: string
}

export const JobFilters: React.FC<JobFiltersProps> = ({
  filters,
  onFilterChange,
  onReset,
  className,
}) => {
  const [skillInput, setSkillInput] = useState('')

  const handleTextChange = (key: keyof JobFilterParams, value: any) => {
    onFilterChange({
      ...filters,
      [key]: value,
    })
  }

  const handleWorkModeToggle = (mode: string) => {
    const currentMode = filters.work_mode
    onFilterChange({
      ...filters,
      work_mode: currentMode === mode ? undefined : mode,
    })
  }

  const handleEmploymentTypeToggle = (type: string) => {
    const currentType = filters.employment_type
    onFilterChange({
      ...filters,
      employment_type: currentType === type ? undefined : type,
    })
  }

  const handleAddSkill = (e: React.KeyboardEvent | React.MouseEvent) => {
    if ('key' in e && e.key !== 'Enter') return
    e.preventDefault()
    if (!skillInput.trim()) return

    const currentSkills = filters.skills || []
    if (!currentSkills.includes(skillInput.trim())) {
      onFilterChange({
        ...filters,
        skills: [...currentSkills, skillInput.trim()],
      })
    }
    setSkillInput('')
  }

  const handleRemoveSkill = (skillToRemove: string) => {
    const currentSkills = filters.skills || []
    onFilterChange({
      ...filters,
      skills: currentSkills.filter((s) => s !== skillToRemove),
    })
  }

  const hasActiveFilters = Boolean(
    filters.search ||
      filters.location ||
      filters.work_mode ||
      filters.employment_type ||
      filters.experience_level ||
      filters.min_salary ||
      filters.max_salary ||
      (filters.skills && filters.skills.length > 0)
  )

  const sortOptions = [
    { value: 'latest', label: 'Most Recent' },
    { value: 'match', label: 'Best Match Score' },
    { value: 'salary', label: 'Highest Salary' },
  ]

  return (
    <FilterPanel
      title="Filter Vacancies"
      hasActiveFilters={hasActiveFilters}
      onReset={onReset}
      className={className}
    >
      {/* Sort By */}
      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-slate-700">Sort By</label>
        <Select
          options={sortOptions}
          value={filters.sort_by || 'latest'}
          onChange={(e) => handleTextChange('sort_by', e.target.value)}
          placeholder=""
        />
      </div>

      {/* Keywords / Role Search */}
      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-slate-700">Job Title or Keyword</label>
        <Input
          leftIcon={<Search className="h-4 w-4" />}
          placeholder="e.g. Frontend Engineer, Product"
          value={filters.search || ''}
          onChange={(e) => handleTextChange('search', e.target.value)}
        />
      </div>

      {/* Location */}
      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-slate-700">Location</label>
        <Input
          leftIcon={<MapPin className="h-4 w-4" />}
          placeholder="e.g. San Francisco, NY, London"
          value={filters.location || ''}
          onChange={(e) => handleTextChange('location', e.target.value)}
        />
      </div>

      {/* Skills Required Filter */}
      <FilterSection title="Skills & Technologies">
        <div className="flex gap-2">
          <Input
            placeholder="Type a skill & Enter"
            value={skillInput}
            onChange={(e) => setSkillInput(e.target.value)}
            onKeyDown={handleAddSkill}
            className="text-xs h-9"
          />
          <Button size="sm" variant="outline" onClick={handleAddSkill} className="shrink-0 h-9">
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        {filters.skills && filters.skills.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-2">
            {filters.skills.map((skill) => (
              <Badge
                key={skill}
                variant="primary"
                size="sm"
                onRemove={() => handleRemoveSkill(skill)}
              >
                {skill}
              </Badge>
            ))}
          </div>
        )}
      </FilterSection>

      {/* Work Mode */}
      <FilterSection title="Work Mode">
        <div className="space-y-2">
          {WORK_MODES.map((mode) => {
            const isChecked = filters.work_mode === mode.value
            return (
              <label
                key={mode.value}
                className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer select-none"
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => handleWorkModeToggle(mode.value)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 h-4 w-4"
                />
                <span>{mode.label}</span>
              </label>
            )
          })}
        </div>
      </FilterSection>

      {/* Employment Type */}
      <FilterSection title="Employment Type">
        <div className="space-y-2">
          {EMPLOYMENT_TYPES.map((type) => {
            const isChecked = filters.employment_type === type.value
            return (
              <label
                key={type.value}
                className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer select-none"
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => handleEmploymentTypeToggle(type.value)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 h-4 w-4"
                />
                <span>{type.label}</span>
              </label>
            )
          })}
        </div>
      </FilterSection>

      {/* Experience Level */}
      <FilterSection title="Experience Level">
        <Select
          options={EXPERIENCE_LEVELS}
          value={filters.experience_level || ''}
          onChange={(e) => handleTextChange('experience_level', e.target.value)}
          placeholder="All Experience Levels"
        />
      </FilterSection>

      {/* Salary Range */}
      <FilterSection title="Annual Compensation ($)">
        <div className="grid grid-cols-2 gap-2">
          <Input
            type="number"
            placeholder="Min ($)"
            value={filters.min_salary || ''}
            onChange={(e) => handleTextChange('min_salary', e.target.value ? Number(e.target.value) : undefined)}
            className="text-xs h-9"
          />
          <Input
            type="number"
            placeholder="Max ($)"
            value={filters.max_salary || ''}
            onChange={(e) => handleTextChange('max_salary', e.target.value ? Number(e.target.value) : undefined)}
            className="text-xs h-9"
          />
        </div>
      </FilterSection>
    </FilterPanel>
  )
}

export default JobFilters
