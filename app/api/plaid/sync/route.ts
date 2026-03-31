import { NextRequest, NextResponse } from 'next/server'
import { plaidClient } from '@/lib/plaid'
import { db } from '@/lib/db'

/**
 * POST /api/plaid/sync
 * Syncs transactions for all connected Plaid items (or a specific item_id).
 * Uses Plaid's /transactions/sync endpoint for incremental updates.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const { item_id } = body

    const items = item_id
      ? await db.plaidItem.findMany({ where: { itemId: item_id } })
      : await db.plaidItem.findMany()

    let totalAdded = 0
    let totalModified = 0
    let totalRemoved = 0

    for (const item of items) {
      let cursor = item.cursor ?? undefined
      let hasMore = true

      while (hasMore) {
        const syncRes = await plaidClient.transactionsSync({
          access_token: item.accessToken,
          cursor,
          count: 500,
        })

        const { added, modified, removed, next_cursor, has_more } = syncRes.data

        // ── Added transactions ─────────────────────────────────────────────
        for (const tx of added) {
          const account = await db.account.findUnique({ where: { plaidId: tx.account_id } })
          if (!account) continue

          await db.transaction.upsert({
            where: { plaidId: tx.transaction_id },
            create: {
              plaidId: tx.transaction_id,
              accountId: account.id,
              amount: tx.amount,
              isoCurrencyCode: tx.iso_currency_code ?? 'USD',
              date: new Date(tx.date),
              name: tx.name,
              merchantName: tx.merchant_name ?? null,
              category: tx.personal_finance_category?.primary ?? tx.category?.[0] ?? null,
              subCategory: tx.personal_finance_category?.detailed ?? tx.category?.[1] ?? null,
              pending: tx.pending,
              logoUrl: tx.logo_url ?? null,
              paymentChannel: tx.payment_channel ?? null,
            },
            update: {
              amount: tx.amount,
              name: tx.name,
              pending: tx.pending,
              category: tx.personal_finance_category?.primary ?? tx.category?.[0] ?? null,
              subCategory: tx.personal_finance_category?.detailed ?? tx.category?.[1] ?? null,
            },
          })
          totalAdded++
        }

        // ── Modified transactions ──────────────────────────────────────────
        for (const tx of modified) {
          await db.transaction.updateMany({
            where: { plaidId: tx.transaction_id },
            data: {
              amount: tx.amount,
              name: tx.name,
              pending: tx.pending,
              category: tx.personal_finance_category?.primary ?? tx.category?.[0] ?? null,
              subCategory: tx.personal_finance_category?.detailed ?? tx.category?.[1] ?? null,
            },
          })
          totalModified++
        }

        // ── Removed transactions ───────────────────────────────────────────
        for (const tx of removed) {
          await db.transaction.deleteMany({ where: { plaidId: tx.transaction_id } })
          totalRemoved++
        }

        cursor = next_cursor
        hasMore = has_more
      }

      // Save cursor and sync timestamp
      await db.plaidItem.update({
        where: { id: item.id },
        data: { cursor, lastSyncedAt: new Date() },
      })

      // Refresh account balances
      const balancesRes = await plaidClient.accountsBalanceGet({ access_token: item.accessToken })
      for (const acc of balancesRes.data.accounts) {
        await db.account.updateMany({
          where: { plaidId: acc.account_id },
          data: {
            currentBalance: acc.balances.current ?? null,
            availableBalance: acc.balances.available ?? null,
          },
        })
      }
    }

    return NextResponse.json({ success: true, totalAdded, totalModified, totalRemoved })
  } catch (err: unknown) {
    console.error('Plaid sync error:', err)
    return NextResponse.json({ error: 'Sync failed' }, { status: 500 })
  }
}
