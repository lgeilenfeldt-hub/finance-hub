import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  try {
    const settings = await db.settings.findUnique({ where: { id: 'singleton' } })
    return NextResponse.json({ settings: settings ?? { reportRecipients: [], reportFrequency: 'weekly', monthlyBudget: null } })
  } catch (err) {
    return NextResponse.json({ error: 'Failed to load settings' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { reportRecipients, reportFrequency, monthlyBudget } = body

    const settings = await db.settings.upsert({
      where: { id: 'singleton' },
      create: {
        id: 'singleton',
        reportRecipients: reportRecipients ?? [],
        reportFrequency: reportFrequency ?? 'weekly',
        monthlyBudget: monthlyBudget ?? null,
      },
      update: {
        reportRecipients: reportRecipients ?? [],
        reportFrequency: reportFrequency ?? 'weekly',
        monthlyBudget: monthlyBudget ?? null,
      },
    })

    return NextResponse.json({ settings })
  } catch (err) {
    return NextResponse.json({ error: 'Failed to save settings' }, { status: 500 })
  }
}
