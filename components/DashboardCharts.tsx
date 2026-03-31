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
]

interface Props {
  spendingByCategory: { name: string; value: number }[]
  monthlyTrend: { month: string; spending: number; income: number }[]
}

export default function DashboardCharts({ spendingByCategory, monthlyTrend }: Props) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Spending by category */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4">Spending by Category</h2>
        {spendingByCategory.length === 0 ? (
          <p className="text-gray-400 text-sm text-center py-12">No spending data yet</p>
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={spendingByCategory}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                dataKey="value"
                paddingAngle={2}
              >
                {spendingByCategory.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(v: number) => formatCurrency(v)} />
              <Legend
                formatter={(value) => (
                  <span className="text-xs text-gray-600">{value}</span>
                )}
              />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Monthly trend */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4">Monthly Trend</h2>
        {monthlyTrend.every((m) => m.spending === 0 && m.income === 0) ? (
          <p className="text-gray-400 text-sm text-center py-12">No trend data yet</p>
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={monthlyTrend} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 12 }} />
              <Tooltip formatter={(v: number) => formatCurrency(v)} />
              <Legend />
              <Bar dataKey="spending" name="Spending" fill="#f43f5e" radius={[4, 4, 0, 0]} />
              <Bar dataKey="income" name="Income" fill="#22c55e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  )
}
