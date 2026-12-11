import React from 'react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { ApplicationsChartData } from '@/types'
import { EmptyState } from '@/components/ui/EmptyState'
import { TrendingUp } from 'lucide-react'

interface ApplicationsOverTimeProps {
  data?: ApplicationsChartData[]
  height?: number
}

export const ApplicationsOverTime: React.FC<ApplicationsOverTimeProps> = ({
  data = [],
  height = 280,
}) => {
  // Safety guard: guarantee we have an array
  const safeData = Array.isArray(data) ? data : []
  if (!safeData || safeData.length === 0) {
    return (
      <div className="h-[280px] flex items-center justify-center">
        <EmptyState
          icon={<TrendingUp className="h-6 w-6" />}
          title="No Activity Data"
          description="Your application timeline will appear here once you begin applying to jobs."
        />
      </div>
    )
  }

  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={safeData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="appGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
          <XAxis
            dataKey="date"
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
            formatter={(value: any) => [`${value} Applications`, 'Submissions']}
          />
          <Area
            type="monotone"
            dataKey="applications"
            stroke="#3B82F6"
            strokeWidth={2.5}
            fillOpacity={1}
            fill="url(#appGradient)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

export default ApplicationsOverTime
