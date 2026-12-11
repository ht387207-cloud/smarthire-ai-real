import React from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'
import { MatchScoreDistributionData } from '@/types'
import { EmptyState } from '@/components/ui/EmptyState'
import { Target } from 'lucide-react'

interface MatchScoreDistributionProps {
  data?: MatchScoreDistributionData[]
  height?: number
}

const SCORE_COLORS = ['#EF4444', '#F97316', '#F59E0B', '#3B82F6', '#10B981']

export const MatchScoreDistribution: React.FC<MatchScoreDistributionProps> = ({
  data = [],
  height = 280,
}) => {
  if (!data || data.length === 0) {
    return (
      <div className="h-[280px] flex items-center justify-center">
        <EmptyState
          icon={<Target className="h-6 w-6" />}
          title="No Match Distribution"
          description="Applicant compatibility score distribution will appear as resumes are analyzed."
        />
      </div>
    )
  }

  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
          <XAxis
            dataKey="range"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: '#64748B' }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: '#64748B' }}
            allowDecimals={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#FFFFFF',
              borderRadius: '8px',
              border: '1px solid #E2E8F0',
              boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
              fontSize: '12px',
            }}
            formatter={(value: any) => [`${value} Candidates`, 'Volume']}
          />
          <Bar dataKey="count" radius={[4, 4, 0, 0]}>
            {data.map((_, index) => (
              <Cell
                key={`cell-${index}`}
                fill={SCORE_COLORS[index % SCORE_COLORS.length]}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export default MatchScoreDistribution
