'use client'

import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts'
import { formatCurrency } from '@/lib/utils'

const COLORS = ['#6366f1', '#ec4899', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#3b82f6', '#a855f7']

interface Month {
  month: string
  spending: number
  income: number
  savings: number
  categories: Record<string, number>
}

interface Props {
  months: Month[]
  allCategories: string[]
}

export default function TrendsCharts({ months, allCategories }: Props) {
  // Flatten category data into chart format
  const categoryData = months.map((m) => ({
    month: m.month,
    ...Object.fromEntries(allCategories.map((c) => [c, Math.round((m.categories[c] ?? 0) * 100) / 100])),
  }))

  return (
    <div className="space-y-6">
      {/* Income vs Spending line chart */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4">Income vs. Spending</h2>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={months}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
            <XAxis dataKey="month" tick={{ fontSize: 11 }} />
            <YAxis tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 11 }} />
            <Tooltip formatter={(v: number) => formatCurrency(v)} />
            <Legend />
            <Line
              type="monotone"
              dataKey="income"
              name="Income"
              stroke="#22c55e"
              strokeWidth={2}
              dot={{ r: 3 }}
            />
            <Line
              type="monotone"
              dataKey="spending"
              name="Spending"
              stroke="#f43f5e"
              strokeWidth={2}
              dot={{ r: 3 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Savings bar chart */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4">Monthly Savings</h2>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={months}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
            <XAxis dataKey="month" tick={{ fontSize: 11 }} />
            <YAxis tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 11 }} />
            <Tooltip formatter={(v: number) => formatCurrency(v)} />
            <ReferenceLine y={0} stroke="#e5e7eb" />
            <Bar
              dataKey="savings"
              name="Savings"
              radius={[4, 4, 0, 0]}
              fill="#6366f1"
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Stacked spending by category */}
      {allCategories.length > 0 && (
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Spending by Category Over Time</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={categoryData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => formatCurrency(v)} />
              <Legend formatter={(v) => <span className="text-xs">{v}</span>} />
              {allCategories.map((cat, i) => (
                <Bar
                  key={cat}
                  dataKey={cat}
                  stackId="a"
                  fill={COLORS[i % COLORS.length]}
                  radius={i === allCategories.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}
