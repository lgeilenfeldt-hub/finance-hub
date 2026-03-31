'use client'

import { useState } from 'react'
import { Trash2, Mail, Bell, Building2, Send, CheckCircle } from 'lucide-react'
import PlaidLinkButton from '@/components/PlaidLinkButton'

interface Settings {
  id: string
  reportRecipients: string[]
  reportFrequency: string
  monthlyBudget: number | null
  updatedAt: Date
}

interface Institution {
  id: string
  institutionName: string | null
  lastSyncedAt: Date | null
  accounts: { name: string; type: string }[]
}

interface Props {
  initialSettings: Settings
  institutions: Institution[]
}

export default function SettingsClient({ initialSettings, institutions: initInstitutions }: Props) {
  const [settings, setSettings] = useState<Settings>(initialSettings)
  const [institutions, setInstitutions] = useState<Institution[]>(initInstitutions)
  const [newEmail, setNewEmail] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [sendingTest, setSendingTest] = useState(false)
  const [testSent, setTestSent] = useState(false)

  async function saveSettings() {
    setSaving(true)
    try {
      await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reportRecipients: settings.reportRecipients,
          reportFrequency: settings.reportFrequency,
          monthlyBudget: settings.monthlyBudget,
        }),
      })
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } finally {
      setSaving(false)
    }
  }

  function addEmail() {
    const email = newEmail.trim()
    if (!email || !email.includes('@')) return
    if (settings.reportRecipients.includes(email)) return
    setSettings((s) => ({ ...s, reportRecipients: [...s.reportRecipients, email] }))
    setNewEmail('')
  }

  function removeEmail(email: string) {
    setSettings((s) => ({ ...s, reportRecipients: s.reportRecipients.filter((e) => e !== email) }))
  }

  async function sendTestReport() {
    setSendingTest(true)
    try {
      await fetch('/api/email/send-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recipients: settings.reportRecipients }),
      })
      setTestSent(true)
      setTimeout(() => setTestSent(false), 4000)
    } finally {
      setSendingTest(false)
    }
  }

  async function removeInstitution(itemId: string) {
    if (!confirm('Remove this institution and all its data?')) return
    await fetch(`/api/plaid/accounts?itemId=${itemId}`, { method: 'DELETE' })
    setInstitutions((prev) => prev.filter((i) => i.id !== itemId))
  }

  return (
    <div className="space-y-6">
      {/* Connected institutions */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-900 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-gray-500" />
            Connected Institutions
          </h2>
          <PlaidLinkButton onSuccess={() => window.location.reload()} />
        </div>

        {institutions.length === 0 ? (
          <p className="text-gray-400 text-sm text-center py-8">No institutions connected yet</p>
        ) : (
          <div className="space-y-3">
            {institutions.map((inst) => (
              <div key={inst.id} className="flex items-start justify-between p-4 bg-gray-50 rounded-xl">
                <div>
                  <p className="font-medium text-gray-900">{inst.institutionName ?? 'Unknown Bank'}</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {inst.accounts.length} account{inst.accounts.length !== 1 ? 's' : ''} •{' '}
                    {inst.accounts.map((a) => a.name).join(', ')}
                  </p>
                  {inst.lastSyncedAt && (
                    <p className="text-xs text-gray-400 mt-1">
                      Last synced {new Date(inst.lastSyncedAt).toLocaleString()}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => removeInstitution(inst.id)}
                  className="text-gray-400 hover:text-red-500 transition-colors p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Email report settings */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 flex items-center gap-2 mb-4">
          <Mail className="w-4 h-4 text-gray-500" />
          Email Reports
        </h2>

        <div className="space-y-4">
          {/* Recipients */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Report Recipients</label>
            <div className="space-y-2">
              {settings.reportRecipients.map((email) => (
                <div key={email} className="flex items-center gap-2">
                  <span className="flex-1 text-sm bg-indigo-50 text-indigo-700 rounded-lg px-3 py-1.5">
                    {email}
                  </span>
                  <button
                    onClick={() => removeEmail(email)}
                    className="text-gray-400 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex gap-2 mt-2">
              <input
                type="email"
                placeholder="Add email address…"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addEmail()}
                className="flex-1 text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button onClick={addEmail} className="btn-secondary text-sm">
                Add
              </button>
            </div>
          </div>

          {/* Frequency */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Bell className="w-3.5 h-3.5 inline mr-1" />
              Report Frequency
            </label>
            <select
              value={settings.reportFrequency}
              onChange={(e) => setSettings((s) => ({ ...s, reportFrequency: e.target.value }))}
              className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="weekly">Weekly (every Monday)</option>
              <option value="monthly">Monthly (1st of the month)</option>
            </select>
          </div>

          {/* Budget */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Monthly Budget Cap (optional)</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
              <input
                type="number"
                placeholder="e.g. 4000"
                value={settings.monthlyBudget ?? ''}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, monthlyBudget: e.target.value ? parseFloat(e.target.value) : null }))
                }
                className="w-full text-sm border border-gray-200 rounded-lg pl-7 pr-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3 pt-2">
            <button onClick={saveSettings} disabled={saving} className="btn-primary disabled:opacity-50">
              {saved ? <CheckCircle className="w-4 h-4" /> : null}
              {saving ? 'Saving…' : saved ? 'Saved!' : 'Save Settings'}
            </button>
            <button
              onClick={sendTestReport}
              disabled={sendingTest || settings.reportRecipients.length === 0}
              className="btn-secondary disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              {sendingTest ? 'Sending…' : testSent ? 'Sent!' : 'Send Test Report'}
            </button>
          </div>

          {settings.reportRecipients.length === 0 && (
            <p className="text-xs text-amber-600 bg-amber-50 rounded-lg px-3 py-2">
              Add at least one recipient to enable email reports.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
