import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  try {
    const accounts = await db.account.findMany({
      include: { plaidItem: { select: { institutionName: true } } },
      orderBy: { type: 'asc' },
    })
    return NextResponse.json({ accounts })
  } catch (err: unknown) {
    console.error('Accounts fetch error:', err)
    return NextResponse.json({ error: 'Failed to fetch accounts' }, { status: 500 })
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const itemId = searchParams.get('itemId')
    if (!itemId) return NextResponse.json({ error: 'Missing itemId' }, { status: 400 })

    await db.plaidItem.delete({ where: { id: itemId } })
    return NextResponse.json({ success: true })
  } catch (err: unknown) {
    console.error('Account delete error:', err)
    return NextResponse.json({ error: 'Failed to remove account' }, { status: 500 })
  }
}
