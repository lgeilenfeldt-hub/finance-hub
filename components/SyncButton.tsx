'use client'

import { useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Props {
  onSync?: () => void
  className?: string
}

export default function SyncButton({ onSync, className }: Props) {
  const [syncing, setSyncing] = useState(false)
  const [last, setLast] = useState<string | null>(null)

  async function handleSync() {
    setSyncing(true)
    try {
      await fetch('/api/plaid/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      })
      setLast(new Date().toLocaleTimeString())
      onSync?.()
    } catch (e) {
      console.error('Sync failed', e)
    } finally {
      setSyncing(false)
    }
  }

  return (
    <div className={cn('flex items-center gap-3', className)}>
      {last && <span className="text-xs text-gray-400">Last synced {last}</span>}
      <button onClick={handleSync} disabled={syncing} className="btn-secondary disabled:opacity-50">
        <RefreshCw className={cn('w-4 h-4', syncing && 'animate-spin')} />
        {syncing ? 'Syncing…' : 'Sync'}
      </button>
    </div>
  )
}
