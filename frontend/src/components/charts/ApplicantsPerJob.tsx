import React from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import { ApplicantsPerJobChartData } from '@/types'
import { EmptyState } from '@/components/ui/EmptyState'
import { BarChart3 } from 'lucide-react'

interface ApplicantsPerJobProps {
  data?: ApplicantsPerJobChartData[]
  height?: number
}

export const ApplicantsPerJob: React.FC<ApplicantsPerJobProps> = ({
  data = [],
  height = 280,
}) => {
  if (!data || data.length === 0) {
    return (
      <div className="h-[280px] flex items-center justify-center">
        <EmptyState
          icon={<BarChart3 className="h-6 w-6" />}
          title="No Job Application Data"
          description="Post your first active job vacancy to monitor incoming candidate volume."
        />
      </div>
    )
  }

  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
          <XAxis
            dataKey="title"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: '#64748B' }}
            interval={0}
            angle={-15}
            textAnchor="end"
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
          />
          <Legend
            iconType="circle"
            wrapperStyle={{ fontSize: '11px', paddingTop: '15px' }}
          />
          <Bar dataKey="applicants" name="Total Applicants" fill="#0EA5E9" radius={[4, 4, 0, 0]} />
          <Bar dataKey="shortlisted" name="Shortlisted" fill="#10B981" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export default ApplicantsPerJob
