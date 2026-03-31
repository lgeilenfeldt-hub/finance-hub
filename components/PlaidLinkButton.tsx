'use client'

import { useCallback, useEffect, useState } from 'react'
import { usePlaidLink } from 'react-plaid-link'
import { Plus, Loader2 } from 'lucide-react'

interface Props {
  onSuccess?: () => void
}

export default function PlaidLinkButton({ onSuccess }: Props) {
  const [linkToken, setLinkToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    async function fetchToken() {
      setLoading(true)
      try {
        const res = await fetch('/api/plaid/create-link-token', { method: 'POST' })
        const data = await res.json()
        setLinkToken(data.link_token)
      } catch (e) {
        console.error('Failed to get link token', e)
      } finally {
        setLoading(false)
      }
    }
    fetchToken()
  }, [])

  const handleSuccess = useCallback(
    async (public_token: string, metadata: { institution: { institution_id: string; name: string } | null }) => {
      setLoading(true)
      try {
        await fetch('/api/plaid/exchange-token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ public_token, institution: metadata.institution }),
        })

        // Kick off an initial sync
        await fetch('/api/plaid/sync', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })

        onSuccess?.()
      } catch (e) {
        console.error('Exchange/sync failed', e)
      } finally {
        setLoading(false)
      }
    },
    [onSuccess],
  )

  const { open, ready } = usePlaidLink({
    token: linkToken ?? '',
    onSuccess: handleSuccess,
  })

  return (
    <button
      onClick={() => open()}
      disabled={!ready || loading}
      className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
      Connect a Bank
    </button>
  )
}
