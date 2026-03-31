'use client'

import { useState, useTransition, useCallback } from 'react'
import { formatCurrency } from '@/lib/utils'
import { Search, ChevronLeft, ChevronRight, SlidersHorizontal } from 'lucide-react'

type Tx = {
  id: string
  plaidId: string
  amount: number
  date: Date | string
  name: string
  merchantName: string | null
  category: string | null
  subCategory: string | null
  pending: boolean
  account: { name: string; mask: string | null; plaidItem: { institutionName: string | null } }
}

interface Props {
  initialTransactions: Tx[]
  initialTotal: number
  accounts: { id: string; name: string; mask: string | null }[]
  categories: string[]
}

const PAGE_SIZE = 50

export default function TransactionsClient({ initialTransactions, initialTotal, accounts, categories }: Props) {
  const [transactions, setTransactions] = useState<Tx[]>(initialTransactions)
  const [total, setTotal] = useState(initialTotal)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [accountId, setAccountId] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [isPending, startTransition] = useTransition()

  const fetchTransactions = useCallback(
    async (opts: { page: number; search: string; category: string; accountId: string }) => {
      const params = new URLSearchParams({
        page: String(opts.page),
        limit: String(PAGE_SIZE),
        ...(opts.search && { search: opts.search }),
        ...(opts.category && { category: opts.category }),
        ...(opts.accountId && { accountId: opts.accountId }),
      })
      const res = await fetch(`/api/transactions?${params}`)
      const data = await res.json()
      setTransactions(data.transactions)
      setTotal(data.total)
    },
    [],
  )

  function handleSearch(val: string) {
    setSearch(val)
    setPage(1)
    startTransition(() => fetchTransactions({ page: 1, search: val, category, accountId }))
  }

  function handleFilter(key: 'category' | 'accountId', val: string) {
    const next = { category, accountId, [key]: val }
    if (key === 'category') setCategory(val)
    else setAccountId(val)
    setPage(1)
    startTransition(() => fetchTransactions({ page: 1, search, ...next }))
  }

  function handlePage(p: number) {
    setPage(p)
    startTransition(() => fetchTransactions({ page: p, search, category, accountId }))
  }

  const totalPages = Math.ceil(total / PAGE_SIZE)

  return (
    <div className="space-y-4">
      {/* Search & filter bar */}
      <div className="card p-4 space-y-3">
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search transactions…"
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="btn-secondary text-sm"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
          </button>
        </div>

        {showFilters && (
          <div className="flex gap-3">
            <select
              value={category}
              onChange={(e) => handleFilter('category', e.target.value)}
              className="flex-1 text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={accountId}
              onChange={(e) => handleFilter('accountId', e.target.value)}
              className="flex-1 text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">All accounts</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} {a.mask ? `(•••• ${a.mask})` : ''}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Transactions list */}
      <div className="card p-0 overflow-hidden">
        <div className={`divide-y divide-gray-50 ${isPending ? 'opacity-60' : ''}`}>
          {transactions.length === 0 ? (
            <p className="text-center text-gray-400 text-sm py-16">No transactions found</p>
          ) : (
            transactions.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition-colors">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {tx.merchantName ?? tx.name}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs text-gray-400">
                      {new Date(tx.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </span>
                    <span className="text-gray-200">•</span>
                    <span className="text-xs text-gray-400">
                      {tx.account.name}
                    </span>
                    {tx.category && (
                      <>
                        <span className="text-gray-200">•</span>
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-indigo-50 text-indigo-700">
                          {tx.category}
                        </span>
                      </>
                    )}
                    {tx.pending && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-yellow-50 text-yellow-700">
                        Pending
                      </span>
                    )}
                  </div>
                </div>
                <span className={`text-sm font-semibold ml-4 ${tx.amount > 0 ? 'text-red-600' : 'text-green-600'}`}>
                  {tx.amount > 0 ? '-' : '+'}
                  {formatCurrency(Math.abs(tx.amount))}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">
            Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total.toLocaleString()}
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => handlePage(page - 1)}
              disabled={page === 1}
              className="btn-secondary disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="flex items-center px-3 text-sm text-gray-600">
              {page} / {totalPages}
            </span>
            <button
              onClick={() => handlePage(page + 1)}
              disabled={page === totalPages}
              className="btn-secondary disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
