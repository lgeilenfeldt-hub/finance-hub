import { db } from '@/lib/db'
import { formatCurrency } from '@/lib/utils'
import SpendingCharts from '@/components/SpendingCharts'
import { startOfMonth, endOfMonth, subMonths } from 'date-fns'

async function getSpendingData(monthOffset = 0) {
  const now = new Date()
  const targetMonth = subMonths(now, monthOffset)
  const start = startOfMonth(targetMonth)
  const end = endOfMonth(targetMonth)

  const transactions = await db.transaction.findMany({
    where: { date: { gte: start, lte: end }, pending: false, amount: { gt: 0 } },
    orderBy: { amount: 'desc' },
  })

  const categoryMap: Record<string, number> = {}
  for (const tx of transactions) {
    const cat = tx.category ?? 'Uncategorized'
    categoryMap[cat] = (categoryMap[cat] ?? 0) + tx.amount
  }

  const byCategory = Object.entries(categoryMap)
    .map(([name, value]) => ({ name, value: Math.round(value * 100) / 100 }))
    .sort((a, b) => b.value - a.value)

  const total = transactions.reduce((s, t) => s + t.amount, 0)

  return { byCategory, total: Math.round(total * 100) / 100, transactions, month: targetMonth }
}

export default async function SpendingPage() {
  const { byCategory, total, transactions, month } = await getSpendingData(0)

  const monthLabel = month.toLocaleString('en-US', { month: 'long', year: 'numeric' })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Spending Breakdown</h1>
        <p className="text-gray-500 text-sm mt-1">{monthLabel}</p>
      </div>

      <SpendingCharts byCategory={byCategory} total={total} />

      {/* Category detail */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4">By Category</h2>
        <div className="space-y-3">
          {byCategory.map((cat, i) => (
            <div key={cat.name}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-medium text-gray-700">{cat.name}</span>
                <span className="text-sm font-semibold text-gray-900">
                  {formatCurrency(cat.value)}{' '}
                  <span className="font-normal text-gray-400 text-xs">
                    ({total > 0 ? Math.round((cat.value / total) * 100) : 0}%)
                  </span>
                </span>
              </div>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${total > 0 ? (cat.value / total) * 100 : 0}%`,
                    backgroundColor: `hsl(${240 - i * 25}, 70%, 60%)`,
                  }}
                />
              </div>
            </div>
          ))}
          {byCategory.length === 0 && (
            <p className="text-gray-400 text-sm text-center py-8">No spending data for this month</p>
          )}
        </div>
      </div>

      {/* Top transactions */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4">Largest Expenses</h2>
        <div className="divide-y divide-gray-50">
          {transactions.slice(0, 15).map((tx) => (
            <div key={tx.id} className="flex items-center justify-between py-3">
              <div>
                <p className="text-sm font-medium text-gray-900">{tx.merchantName ?? tx.name}</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {tx.category ?? 'Uncategorized'} •{' '}
                  {new Date(tx.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </p>
              </div>
              <span className="text-sm font-semibold text-red-600">
                -{formatCurrency(tx.amount)}
              </span>
            </div>
          ))}
          {transactions.length === 0 && (
            <p className="text-gray-400 text-sm text-center py-8">No transactions found</p>
          )}
        </div>
      </div>
    </div>
  )
}
