import { db } from '@/lib/db'
import SettingsClient from '@/components/SettingsClient'

async function getSettings() {
  const [settings, institutions] = await Promise.all([
    db.settings.findUnique({ where: { id: 'singleton' } }),
    db.plaidItem.findMany({
      select: { id: true, institutionName: true, lastSyncedAt: true, accounts: { select: { name: true, type: true } } },
    }),
  ])
  return { settings, institutions }
}

export default async function SettingsPage() {
  const { settings, institutions } = await getSettings()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Settings</h1>
        <p className="text-gray-500 text-sm mt-1">Manage connections and email reports</p>
      </div>
      <SettingsClient
        initialSettings={settings ?? {
          id: 'singleton',
          reportRecipients: [],
          reportFrequency: 'weekly',
          monthlyBudget: null,
          updatedAt: new Date(),
        }}
        institutions={institutions}
      />
    </div>
  )
}
