import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { startOfMonth, endOfMonth, subMonths, startOfDay } from 'date-fns'

export async function GET() {
  try {
    const now = new Date()
    const startOfThisMonth = startOfMonth(now)
    const endOfThisMonth = endOfMonth(now)
    const startOfLastMonth = startOfMonth(subMonths(now, 1))
    const endOfLastMonth = endOfMonth(subMonths(now, 1))

    // All accounts with balances
    const accounts = await db.account.findMany({
      include: { plaidItem: { select: { institutionName: true } } },
    })

    // This month's spending (positive amounts = expenses)
    const thisMonthTxs = await db.transaction.findMany({
      where: {
        date: { gte: startOfThisMonth, lte: endOfThisMonth },
        pending: false,
        amount: { gt: 0 },
      },
    })

    // Last month's spending
    const lastMonthTxs = await db.transaction.findMany({
      where: {
        date: { gte: startOfLastMonth, lte: endOfLastMonth },
        pending: false,
        amount: { gt: 0 },
      },
    })

    // Spending by category (this month)
    const categoryMap: Record<string, number> = {}
    for (const tx of thisMonthTxs) {
      const cat = tx.category ?? 'Uncategorized'
      categoryMap[cat] = (categoryMap[cat] ?? 0) + tx.amount
    }
    const spendingByCategory = Object.entries(categoryMap)
      .map(([name, value]) => ({ name, value: Math.round(value * 100) / 100 }))
      .sort((a, b) => b.value - a.value)

    // Monthly trend (last 6 months)
    const monthlyTrend = []
    for (let i = 5; i >= 0; i--) {
      const monthDate = subMonths(now, i)
      const txs = await db.transaction.findMany({
        where: {
          date: { gte: startOfMonth(monthDate), lte: endOfMonth(monthDate) },
          pending: false,
        },
      })
      const spending = txs.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0)
      const income = txs.filter((t) => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0)
      monthlyTrend.push({
        month: monthDate.toLocaleString('en-US', { month: 'short' }),
        spending: Math.round(spending * 100) / 100,
        income: Math.round(income * 100) / 100,
      })
    }

    // Recent transactions
    const recentTransactions = await db.transaction.findMany({
      include: { account: { select: { name: true, mask: true } } },
      orderBy: { date: 'desc' },
      take: 10,
    })

    const totalAssets = accounts
      .filter((a) => ['depository', 'investment'].includes(a.type))
      .reduce((s, a) => s + (a.currentBalance ?? 0), 0)

    const totalLiabilities = accounts
      .filter((a) => ['credit', 'loan'].includes(a.type))
      .reduce((s, a) => s + (a.currentBalance ?? 0), 0)

    const thisMonthSpending = thisMonthTxs.reduce((s, t) => s + t.amount, 0)
    const lastMonthSpending = lastMonthTxs.reduce((s, t) => s + t.amount, 0)
    const spendingChange =
      lastMonthSpending > 0
        ? ((thisMonthSpending - lastMonthSpending) / lastMonthSpending) * 100
        : 0

    return NextResponse.json({
      summary: {
        totalAssets: Math.round(totalAssets * 100) / 100,
        totalLiabilities: Math.round(totalLiabilities * 100) / 100,
        netWorth: Math.round((totalAssets - totalLiabilities) * 100) / 100,
        thisMonthSpending: Math.round(thisMonthSpending * 100) / 100,
        lastMonthSpending: Math.round(lastMonthSpending * 100) / 100,
        spendingChange: Math.round(spendingChange * 10) / 10,
      },
      accounts,
      spendingByCategory,
      monthlyTrend,
      recentTransactions,
    })
  } catch (err: unknown) {
    console.error('Dashboard error:', err)
    return NextResponse.json({ error: 'Failed to load dashboard data' }, { status: 500 })
  }
}
