'use client'

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts'
import { formatCurrency } from '@/lib/utils'

const COLORS = [
  '#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#f97316',
  '#eab308', '#22c55e', '#14b8a6', '#3b82f6', '#a855f7',
  '#06b6d4', '#84cc16',
]

interface Props {
  byCategory: { name: string; value: number }[]
  total: number
}

export default function SpendingCharts({ byCategory, total }: Props) {
  if (byCategory.length === 0) return null

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-1">Category Distribution</h2>
        <p className="text-2xl font-bold text-gray-900 mb-4">{formatCurrency(total)}</p>
        <ResponsiveContainer width="100%" height={280}>
          <PieChart>
            <Pie
              data={byCategory}
              cx="50%"
              cy="50%"
              innerRadius={55}
              outerRadius={100}
              dataKey="value"
              paddingAngle={2}
            >
              {byCategory.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip formatter={(v: number) => formatCurrency(v)} />
            <Legend formatter={(value) => <span className="text-xs text-gray-600">{value}</span>} />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4">Spending by Category</h2>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={byCategory.slice(0, 8)} layout="vertical" margin={{ left: 16 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
            <XAxis type="number" tickFormatter={(v) => `$${v}`} tick={{ fontSize: 11 }} />
            <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={110} />
            <Tooltip formatter={(v: number) => formatCurrency(v)} />
            <Bar dataKey="value" name="Spending" radius={[0, 4, 4, 0]}>
              {byCategory.slice(0, 8).map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
