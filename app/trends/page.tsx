import { db } from '@/lib/db'
import { formatCurrency } from '@/lib/utils'
import TrendsCharts from '@/components/TrendsCharts'
import { startOfMonth, endOfMonth, subMonths } from 'date-fns'

async function getTrendsData() {
  const now = new Date()
  const months = []

  for (let i = 11; i >= 0; i--) {
    const d = subMonths(now, i)
    const txs = await db.transaction.findMany({
      where: { date: { gte: startOfMonth(d), lte: endOfMonth(d) }, pending: false },
    })

    const spending = txs.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0)
    const income = txs.filter((t) => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0)

    // Category breakdown per month
    const catMap: Record<string, number> = {}
    for (const tx of txs.filter((t) => t.amount > 0)) {
      const cat = tx.category ?? 'Uncategorized'
      catMap[cat] = (catMap[cat] ?? 0) + tx.amount
    }

    months.push({
      month: d.toLocaleString('en-US', { month: 'short', year: '2-digit' }),
      spending: Math.round(spending * 100) / 100,
      income: Math.round(income * 100) / 100,
      savings: Math.round((income - spending) * 100) / 100,
      categories: catMap,
    })
  }

  // Get all unique categories across all months
  const allCategories = Array.from(new Set(months.flatMap((m) => Object.keys(m.categories)))).slice(0, 8)

  return { months, allCategories }
}

export default async function TrendsPage() {
  const { months, allCategories } = await getTrendsData()

  const avgSpending =
    months.length > 0 ? months.reduce((s, m) => s + m.spending, 0) / months.length : 0
  const avgIncome =
    months.length > 0 ? months.reduce((s, m) => s + m.income, 0) / months.length : 0

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Trends</h1>
        <p className="text-gray-500 text-sm mt-1">12-month overview</p>
      </div>

      {/* Averages */}
      <div className="grid grid-cols-3 gap-4">
        <div className="card text-center">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Avg Monthly Spending</p>
          <p className="text-xl font-bold text-red-600">{formatCurrency(avgSpending)}</p>
        </div>
        <div className="card text-center">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Avg Monthly Income</p>
          <p className="text-xl font-bold text-green-600">{formatCurrency(avgIncome)}</p>
        </div>
        <div className="card text-center">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Avg Monthly Savings</p>
          <p className={`text-xl font-bold ${avgIncome - avgSpending >= 0 ? 'text-indigo-600' : 'text-orange-600'}`}>
            {formatCurrency(avgIncome - avgSpending)}
          </p>
        </div>
      </div>

      <TrendsCharts months={months} allCategories={allCategories} />
    </div>
  )
}
