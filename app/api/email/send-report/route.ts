import { NextRequest, NextResponse } from 'next/server'
import { resend, getReportRecipients } from '@/lib/email'
import { db } from '@/lib/db'
import { FinanceReport } from '@/emails/FinanceReport'
import { startOfMonth, endOfMonth, subMonths, format } from 'date-fns'
import { render } from '@react-email/components'
import React from 'react'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))

    // Determine recipients: prefer body, then DB settings, then env var
    let recipients: string[] = body.recipients ?? []
    if (recipients.length === 0) {
      const settings = await db.settings.findUnique({ where: { id: 'singleton' } })
      recipients = settings?.reportRecipients ?? []
    }
    if (recipients.length === 0) {
      recipients = getReportRecipients()
    }
    if (recipients.length === 0) {
      return NextResponse.json({ error: 'No recipients configured' }, { status: 400 })
    }

    const now = new Date()
    const startThisMonth = startOfMonth(now)
    const endThisMonth = endOfMonth(now)

    const settings = await db.settings.findUnique({ where: { id: 'singleton' } })

    // Transactions this month
    const txs = await db.transaction.findMany({
      where: { date: { gte: startThisMonth, lte: endThisMonth }, pending: false },
    })

    const totalSpending = txs.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0)
    const totalIncome = txs.filter((t) => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0)

    // Category breakdown
    const catMap: Record<string, number> = {}
    for (const tx of txs.filter((t) => t.amount > 0)) {
      const cat = tx.category ?? 'Uncategorized'
      catMap[cat] = (catMap[cat] ?? 0) + tx.amount
    }
    const topCategories = Object.entries(catMap)
      .map(([name, value]) => ({ name, value: Math.round(value * 100) / 100 }))
      .sort((a, b) => b.value - a.value)

    // Monthly trend (last 6 months)
    const monthlyTrend = []
    for (let i = 5; i >= 0; i--) {
      const d = subMonths(now, i)
      const monthTxs = await db.transaction.findMany({
        where: { date: { gte: startOfMonth(d), lte: endOfMonth(d) }, pending: false },
      })
      monthlyTrend.push({
        month: d.toLocaleString('en-US', { month: 'short', year: '2-digit' }),
        spending: monthTxs.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0),
        income: monthTxs.filter((t) => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0),
      })
    }

    const period = format(now, 'MMMM yyyy')

    const html = await render(
      React.createElement(FinanceReport, {
        period,
        totalSpending: Math.round(totalSpending * 100) / 100,
        totalIncome: Math.round(totalIncome * 100) / 100,
        netSavings: Math.round((totalIncome - totalSpending) * 100) / 100,
        topCategories,
        monthlyTrend,
        monthlyBudget: settings?.monthlyBudget ?? null,
      }),
    )

    await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL ?? 'Finance Hub <reports@yourdomain.com>',
      to: recipients,
      subject: `💰 Finance Report — ${period}`,
      html,
    })

    return NextResponse.json({ success: true, recipients, period })
  } catch (err: unknown) {
    console.error('Send report error:', err)
    return NextResponse.json({ error: 'Failed to send report' }, { status: 500 })
  }
}
