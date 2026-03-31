import { db } from '@/lib/db'
import { formatCurrency } from '@/lib/utils'
import TransactionsClient from '@/components/TransactionsClient'

async function getInitialData() {
  const [transactions, total, accounts, categories] = await Promise.all([
    db.transaction.findMany({
      include: { account: { select: { name: true, mask: true, plaidItem: { select: { institutionName: true } } } } },
      orderBy: { date: 'desc' },
      take: 50,
    }),
    db.transaction.count(),
    db.account.findMany({ select: { id: true, name: true, mask: true } }),
    db.transaction.findMany({ select: { category: true }, distinct: ['category'] }),
  ])
  return {
    transactions,
    total,
    accounts,
    categories: categories.map((c) => c.category).filter(Boolean) as string[],
  }
}

export default async function TransactionsPage() {
  const { transactions, total, accounts, categories } = await getInitialData()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Transactions</h1>
        <p className="text-gray-500 text-sm mt-1">{total.toLocaleString()} total transactions</p>
      </div>
      <TransactionsClient
        initialTransactions={transactions as Parameters<typeof TransactionsClient>[0]['initialTransactions']}
        initialTotal={total}
        accounts={accounts}
        categories={categories}
      />
    </div>
  )
}
