import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const page = parseInt(searchParams.get('page') ?? '1', 10)
    const limit = parseInt(searchParams.get('limit') ?? '50', 10)
    const search = searchParams.get('search') ?? ''
    const category = searchParams.get('category') ?? ''
    const accountId = searchParams.get('accountId') ?? ''
    const from = searchParams.get('from')
    const to = searchParams.get('to')

    const where: Parameters<typeof db.transaction.findMany>[0]['where'] = {}

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { merchantName: { contains: search, mode: 'insensitive' } },
      ]
    }
    if (category) where.category = category
    if (accountId) where.accountId = accountId
    if (from || to) {
      where.date = {}
      if (from) where.date.gte = new Date(from)
      if (to) where.date.lte = new Date(to)
    }

    const [transactions, total] = await Promise.all([
      db.transaction.findMany({
        where,
        include: { account: { select: { name: true, mask: true, plaidItem: { select: { institutionName: true } } } } },
        orderBy: { date: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.transaction.count({ where }),
    ])

    return NextResponse.json({ transactions, total, page, limit, pages: Math.ceil(total / limit) })
  } catch (err: unknown) {
    console.error('Transactions fetch error:', err)
    return NextResponse.json({ error: 'Failed to fetch transactions' }, { status: 500 })
  }
}
