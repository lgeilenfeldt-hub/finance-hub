import { db } from '@/lib/db'
import { formatCurrency, formatShortDate } from '@/lib/utils'
import { startOfMonth, endOfMonth, subMonths, startOfMonth as som } from 'date-fns'
import PlaidLinkButton from '@/components/PlaidLinkButton'
import SyncButton from '@/components/SyncButton'
import DashboardCharts from '@/components/DashboardCharts'
import { TrendingDown, TrendingUp, DollarSign, Landmark, ArrowUpRight, ArrowDownRight } from 'lucide-react'

async function getDashboardData() {
  const now = new Date()
  const startThisMonth = startOfMonth(now)
  const endThisMonth = endOfMonth(now)
  const startLastMonth = startOfMonth(subMonths(now, 1))
  const endLastMonth = endOfMonth(subMonths(now, 1))

  const accounts = await db.account.findMany({
    include: { plaidItem: { select: { institutionName: true } } },
  })

  const thisMonthTxs = await db.transaction.findMany({
    where: { date: { gte: startThisMonth, lte: endThisMonth }, pending: false, amount: { gt: 0 } },
  })

  const lastMonthTxs = await db.transaction.findMany({
    where: { date: { gte: startLastMonth, lte: endLastMonth }, pending: false, amount: { gt: 0 } },
  })

  const recentTransactions = await db.transaction.findMany({
    include: { account: { select: { name: true, mask: true } } },
    orderBy: { date: 'desc' },
    take: 8,
  })

  // Category breakdown for this month
  const catMap: Record<string, number> = {}
  for (const tx of thisMonthTxs) {
    const cat = tx.category ?? 'Uncategorized'
    catMap[cat] = (catMap[cat] ?? 0) + tx.amount
  }
  const spendingByCategory = Object.entries(catMap)
    .map(([name, value]) => ({ name, value: Math.round(value * 100) / 100 }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8)

  // Monthly trend (last 6 months)
  const monthlyTrend = []
  for (let i = 5; i >= 0; i--) {
    const d = subMonths(now, i)
    const txs = await db.transaction.findMany({
      where: { date: { gte: startOfMonth(d), lte: endOfMonth(d) }, pending: false },
    })
    const spending = txs.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0)
    const income = txs.filter((t) => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0)
    monthlyTrend.push({
      month: d.toLocaleString('en-US', { month: 'short' }),
      spending: Math.round(spending * 100) / 100,
      income: Math.round(income * 100) / 100,
    })
  }

  const totalAssets = accounts
    .filter((a) => ['depository', 'investment'].includes(a.type))
    .reduce((s, a) => s + (a.currentBalance ?? 0), 0)
  const totalLiabilities = accounts
    .filter((a) => ['credit', 'loan'].includes(a.type))
    .reduce((s, a) => s + (a.currentBalance ?? 0), 0)
  const thisMonthSpending = thisMonthTxs.reduce((s, t) => s + t.amount, 0)
  const lastMonthSpending = lastMonthTxs.reduce((s, t) => s + t.amount, 0)
  const spendingChange =
    lastMonthSpending > 0 ? ((thisMonthSpending - lastMonthSpending) / lastMonthSpending) * 100 : 0

  return {
    summary: {
      totalAssets,
      totalLiabilities,
      netWorth: totalAssets - totalLiabilities,
      thisMonthSpending,
      spendingChange: Math.round(spendingChange * 10) / 10,
    },
    spendingByCategory,
    monthlyTrend,
    recentTransactions,
    hasAccounts: accounts.length > 0,
  }
}

export default async function DashboardPage() {
  const { summary, spendingByCategory, monthlyTrend, recentTransactions, hasAccounts } =
    await getDashboardData()

  if (!hasAccounts) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="w-16 h-16 bg-indigo-100 rounded-2xl flex items-center justify-center mb-6">
          <Landmark className="w-8 h-8 text-indigo-600" />
        </div>
        <h1 className="text-2xl font-semibold text-gray-900 mb-2">Welcome to Finance Hub</h1>
        <p className="text-gray-500 mb-8 max-w-sm">
          Connect your bank accounts to get a complete picture of your finances.
        </p>
        <PlaidLinkButton />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">
            {new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' })}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <SyncButton />
          <PlaidLinkButton />
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Net Worth"
          value={formatCurrency(summary.netWorth)}
          icon={<DollarSign className="w-5 h-5" />}
          color="indigo"
        />
        <StatCard
          label="Total Assets"
          value={formatCurrency(summary.totalAssets)}
          icon={<TrendingUp className="w-5 h-5" />}
          color="green"
        />
        <StatCard
          label="Total Liabilities"
          value={formatCurrency(summary.totalLiabilities)}
          icon={<TrendingDown className="w-5 h-5" />}
          color="red"
        />
        <StatCard
          label="This Month's Spending"
          value={formatCurrency(summary.thisMonthSpending)}
          icon={
            summary.spendingChange > 0 ? (
              <ArrowUpRight className="w-5 h-5" />
            ) : (
              <ArrowDownRight className="w-5 h-5" />
            )
          }
          badge={
            summary.spendingChange !== 0
              ? `${summary.spendingChange > 0 ? '+' : ''}${summary.spendingChange}% vs last month`
              : undefined
          }
          color={summary.spendingChange > 0 ? 'orange' : 'green'}
        />
      </div>

      {/* Charts row */}
      <DashboardCharts spendingByCategory={spendingByCategory} monthlyTrend={monthlyTrend} />

      {/* Recent Transactions */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-900">Recent Transactions</h2>
          <a href="/transactions" className="text-sm text-indigo-600 hover:underline">
            View all
          </a>
        </div>
        <div className="divide-y divide-gray-50">
          {recentTransactions.map((tx) => (
            <div key={tx.id} className="flex items-center justify-between py-3">
              <div>
                <p className="text-sm font-medium text-gray-900">{tx.merchantName ?? tx.name}</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {tx.account.name} •{' '}
                  {new Date(tx.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </p>
              </div>
              <span
                className={`text-sm font-semibold ${tx.amount > 0 ? 'text-red-600' : 'text-green-600'}`}
              >
                {tx.amount > 0 ? '-' : '+'}
                {formatCurrency(Math.abs(tx.amount))}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function StatCard({
  label,
  value,
  icon,
  badge,
  color = 'indigo',
}: {
  label: string
  value: string
  icon: React.ReactNode
  badge?: string
  color?: 'indigo' | 'green' | 'red' | 'orange'
}) {
  const colors = {
    indigo: 'bg-indigo-50 text-indigo-600',
    green: 'bg-green-50 text-green-600',
    red: 'bg-red-50 text-red-600',
    orange: 'bg-orange-50 text-orange-600',
  }
  return (
    <div className="card">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
          {badge && <p className="text-xs text-gray-400 mt-1">{badge}</p>}
        </div>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${colors[color]}`}>
          {icon}
        </div>
      </div>
    </div>
  )
}
