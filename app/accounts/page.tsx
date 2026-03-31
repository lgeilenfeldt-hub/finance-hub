import { db } from '@/lib/db'
import { formatCurrency } from '@/lib/utils'
import PlaidLinkButton from '@/components/PlaidLinkButton'
import { Building2, CreditCard, PiggyBank, TrendingUp } from 'lucide-react'

async function getAccounts() {
  const accounts = await db.account.findMany({
    include: { plaidItem: { select: { institutionName: true, id: true, lastSyncedAt: true } } },
    orderBy: [{ type: 'asc' }, { name: 'asc' }],
  })
  return accounts
}

const typeIcon: Record<string, React.ElementType> = {
  depository: PiggyBank,
  credit: CreditCard,
  loan: Building2,
  investment: TrendingUp,
}

const typeLabel: Record<string, string> = {
  depository: 'Bank Accounts',
  credit: 'Credit Cards',
  loan: 'Loans',
  investment: 'Investments',
}

const typeColor: Record<string, string> = {
  depository: 'bg-blue-50 text-blue-600',
  credit: 'bg-purple-50 text-purple-600',
  loan: 'bg-orange-50 text-orange-600',
  investment: 'bg-green-50 text-green-600',
}

export default async function AccountsPage() {
  const accounts = await getAccounts()

  // Group by type
  const grouped = accounts.reduce<Record<string, typeof accounts>>((acc, a) => {
    const key = a.type
    if (!acc[key]) acc[key] = []
    acc[key].push(a)
    return acc
  }, {})

  const totalAssets = accounts
    .filter((a) => ['depository', 'investment'].includes(a.type))
    .reduce((s, a) => s + (a.currentBalance ?? 0), 0)
  const totalLiabilities = accounts
    .filter((a) => ['credit', 'loan'].includes(a.type))
    .reduce((s, a) => s + (a.currentBalance ?? 0), 0)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Accounts</h1>
          <p className="text-gray-500 text-sm mt-1">{accounts.length} connected account{accounts.length !== 1 ? 's' : ''}</p>
        </div>
        <PlaidLinkButton />
      </div>

      {/* Net summary */}
      <div className="grid grid-cols-3 gap-4">
        <div className="card text-center">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Total Assets</p>
          <p className="text-xl font-bold text-green-600">{formatCurrency(totalAssets)}</p>
        </div>
        <div className="card text-center">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Total Liabilities</p>
          <p className="text-xl font-bold text-red-600">{formatCurrency(totalLiabilities)}</p>
        </div>
        <div className="card text-center">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Net Worth</p>
          <p className="text-xl font-bold text-indigo-600">{formatCurrency(totalAssets - totalLiabilities)}</p>
        </div>
      </div>

      {/* Grouped accounts */}
      {Object.entries(grouped).map(([type, accs]) => {
        const Icon = typeIcon[type] ?? Building2
        const label = typeLabel[type] ?? type
        const color = typeColor[type] ?? 'bg-gray-50 text-gray-600'

        return (
          <div key={type} className="card">
            <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <span className={`w-8 h-8 rounded-lg flex items-center justify-center ${color}`}>
                <Icon className="w-4 h-4" />
              </span>
              {label}
            </h2>
            <div className="space-y-3">
              {accs.map((acc) => (
                <div key={acc.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                  <div>
                    <p className="font-medium text-gray-900">{acc.name}</p>
                    <p className="text-sm text-gray-500 mt-0.5">
                      {acc.plaidItem.institutionName ?? 'Unknown Bank'}
                      {acc.mask ? ` •••• ${acc.mask}` : ''}
                      {acc.subtype ? ` — ${acc.subtype}` : ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-gray-900">
                      {formatCurrency(acc.currentBalance ?? 0, acc.isoCurrencyCode ?? 'USD')}
                    </p>
                    {acc.availableBalance != null && acc.availableBalance !== acc.currentBalance && (
                      <p className="text-xs text-gray-400 mt-0.5">
                        {formatCurrency(acc.availableBalance)} available
                      </p>
                    )}
                    {acc.limit != null && (
                      <p className="text-xs text-gray-400 mt-0.5">
                        {formatCurrency(acc.limit)} limit
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      })}

      {accounts.length === 0 && (
        <div className="card text-center py-16">
          <p className="text-gray-500 mb-4">No accounts connected yet.</p>
          <PlaidLinkButton />
        </div>
      )}
    </div>
  )
}
