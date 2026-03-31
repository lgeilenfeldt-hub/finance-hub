import { NextRequest, NextResponse } from 'next/server'
import { plaidClient } from '@/lib/plaid'
import { db } from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    const { public_token, institution } = await req.json()

    // Exchange public token for access token
    const exchangeRes = await plaidClient.itemPublicTokenExchange({ public_token })
    const { access_token, item_id } = exchangeRes.data

    // Upsert the Plaid item
    const plaidItem = await db.plaidItem.upsert({
      where: { itemId: item_id },
      create: {
        accessToken: access_token,
        itemId: item_id,
        institutionId: institution?.institution_id ?? null,
        institutionName: institution?.name ?? null,
      },
      update: {
        accessToken: access_token,
        institutionId: institution?.institution_id ?? null,
        institutionName: institution?.name ?? null,
      },
    })

    // Fetch and save accounts immediately
    const accountsRes = await plaidClient.accountsGet({ access_token })
    for (const acc of accountsRes.data.accounts) {
      await db.account.upsert({
        where: { plaidId: acc.account_id },
        create: {
          plaidId: acc.account_id,
          name: acc.name,
          officialName: acc.official_name ?? null,
          type: acc.type,
          subtype: acc.subtype ?? null,
          mask: acc.mask ?? null,
          currentBalance: acc.balances.current ?? null,
          availableBalance: acc.balances.available ?? null,
          limit: acc.balances.limit ?? null,
          isoCurrencyCode: acc.balances.iso_currency_code ?? 'USD',
          plaidItemId: plaidItem.id,
        },
        update: {
          name: acc.name,
          officialName: acc.official_name ?? null,
          currentBalance: acc.balances.current ?? null,
          availableBalance: acc.balances.available ?? null,
          limit: acc.balances.limit ?? null,
        },
      })
    }

    return NextResponse.json({ success: true, item_id })
  } catch (err: unknown) {
    console.error('Plaid exchange-token error:', err)
    return NextResponse.json({ error: 'Failed to exchange token' }, { status: 500 })
  }
}
