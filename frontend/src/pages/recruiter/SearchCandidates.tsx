import React, { useState, useEffect } from 'react'
import { searchCandidates } from '@/api/candidates'
import { Application } from '@/types'
import { RecruiterLayout } from '@/components/layout/RecruiterLayout'
import { CandidateCard } from '@/components/candidates/CandidateCard'
import { SearchInput } from '@/components/ui/SearchInput'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { Users, Search, MapPin, Plus, RotateCcw } from 'lucide-react'

export const SearchCandidates: React.FC = () => {
  const [candidates, setCandidates] = useState<Application[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(true)

  // Filters
  const [skills, setSkills] = useState<string[]>([])
  const [skillInput, setSkillInput] = useState<string>('')
  const [location, setLocation] = useState<string>('')
  const [minExp, setMinExp] = useState<number>(0)

  const fetchCandidates = async () => {
    setIsLoading(true)
    try {
      const res = await searchCandidates({
        skills: skills.length > 0 ? skills : undefined,
        location: location || undefined,
        min_experience: minExp > 0 ? minExp : undefined,
        page: 1,
        page_size: 50,
      })
      setCandidates(Array.isArray(res) ? res : [])
    } catch {
      setCandidates([])
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchCandidates()
  }, [skills, location, minExp])

  const handleAddSkill = (e: React.KeyboardEvent | React.MouseEvent) => {
    if ('key' in e && e.key !== 'Enter') return
    e.preventDefault()
    if (!skillInput.trim()) return

    if (!skills.includes(skillInput.trim())) {
      setSkills([...skills, skillInput.trim()])
    }
    setSkillInput('')
  }

  const handleRemoveSkill = (s: string) => {
    setSkills(skills.filter((item) => item !== s))
  }

  const handleReset = () => {
    setSkills([])
    setLocation('')
    setMinExp(0)
  }

  return (
    <RecruiterLayout>
      <div className="space-y-6 fade-in">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Search Candidate Pool</h1>
            <p className="text-xs text-slate-500 mt-1">
              Search across all active applicants across your open and historical requisitions
            </p>
          </div>

          {(skills.length > 0 || location || minExp > 0) && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleReset}
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            >
              Reset Filters
            </Button>
          )}
        </div>

        {/* Filter Controls Row */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Skills Tag Input */}
            <div className="space-y-1.5 sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">Filter by Skills</label>
              <div className="flex gap-2">
                <Input
                  placeholder="Type a skill & Enter (e.g. React, Python, AWS)"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={handleAddSkill}
                />
                <Button variant="outline" onClick={handleAddSkill}>
                  Add
                </Button>
              </div>
              {skills.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {skills.map((s) => (
                    <Badge key={s} variant="primary" size="sm" onRemove={() => handleRemoveSkill(s)}>
                      {s}
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            {/* Location */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">Location</label>
              <Input
                placeholder="e.g. San Francisco, Remote"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                leftIcon={<MapPin className="h-4 w-4 text-slate-400" />}
              />
            </div>
          </div>
        </div>

        {/* Candidate Feed */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : candidates.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {candidates.map((c) => (
              <CandidateCard key={c.id} application={c} />
            ))}
          </div>
        ) : (
          <div className="p-10 bg-white rounded-2xl border border-slate-200">
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              title="No Candidates Found"
              description="No candidates match your current filter criteria. Try adjusting the skill requirements."
              actionLabel="Clear Filters"
              onAction={handleReset}
            />
          </div>
        )}
      </div>
    </RecruiterLayout>
  )
}

export default SearchCandidates
