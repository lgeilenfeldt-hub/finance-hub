import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
  Row,
  Column,
} from '@react-email/components'
import * as React from 'react'

interface CategoryItem {
  name: string
  value: number
}

interface MonthData {
  month: string
  spending: number
  income: number
}

interface Props {
  period: string          // e.g. "March 2026" or "Week of Mar 25 – Mar 31"
  totalSpending: number
  totalIncome: number
  netSavings: number
  topCategories: CategoryItem[]
  monthlyTrend: MonthData[]
  monthlyBudget?: number | null
}

function fmt(n: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n)
}

export function FinanceReport({
  period,
  totalSpending,
  totalIncome,
  netSavings,
  topCategories,
  monthlyTrend,
  monthlyBudget,
}: Props) {
  const budgetUsed = monthlyBudget ? (totalSpending / monthlyBudget) * 100 : null
  const overBudget = budgetUsed ? budgetUsed > 100 : false

  return (
    <Html>
      <Head />
      <Preview>Finance Report: {period}</Preview>
      <Body style={body}>
        <Container style={container}>
          {/* Header */}
          <Section style={header}>
            <Heading style={headerTitle}>💰 Finance Report</Heading>
            <Text style={headerSubtitle}>{period}</Text>
          </Section>

          {/* Summary Cards */}
          <Section style={cardSection}>
            <Row>
              <Column style={card}>
                <Text style={cardLabel}>Total Spending</Text>
                <Text style={{ ...cardValue, color: '#ef4444' }}>{fmt(totalSpending)}</Text>
              </Column>
              <Column style={card}>
                <Text style={cardLabel}>Total Income</Text>
                <Text style={{ ...cardValue, color: '#22c55e' }}>{fmt(totalIncome)}</Text>
              </Column>
              <Column style={card}>
                <Text style={cardLabel}>Net Savings</Text>
                <Text style={{ ...cardValue, color: netSavings >= 0 ? '#6366f1' : '#f97316' }}>
                  {fmt(netSavings)}
                </Text>
              </Column>
            </Row>
          </Section>

          {/* Budget Alert */}
          {budgetUsed !== null && (
            <Section style={{ ...alertSection, background: overBudget ? '#fef2f2' : '#f0fdf4', borderColor: overBudget ? '#fca5a5' : '#86efac' }}>
              <Text style={{ ...alertText, color: overBudget ? '#dc2626' : '#16a34a' }}>
                {overBudget
                  ? `⚠️ Over budget! Spent ${fmt(totalSpending)} of ${fmt(monthlyBudget!)} (${Math.round(budgetUsed)}%)`
                  : `✅ On track — ${fmt(totalSpending)} of ${fmt(monthlyBudget!)} budget used (${Math.round(budgetUsed)}%)`}
              </Text>
            </Section>
          )}

          <Hr style={divider} />

          {/* Top Categories */}
          <Section>
            <Heading style={sectionTitle}>Top Spending Categories</Heading>
            {topCategories.slice(0, 8).map((cat, i) => (
              <Row key={cat.name} style={categoryRow}>
                <Column style={{ width: '60%' }}>
                  <Text style={categoryName}>{i + 1}. {cat.name}</Text>
                </Column>
                <Column style={{ textAlign: 'right' as const }}>
                  <Text style={categoryAmount}>{fmt(cat.value)}</Text>
                </Column>
              </Row>
            ))}
          </Section>

          <Hr style={divider} />

          {/* Monthly Trend */}
          <Section>
            <Heading style={sectionTitle}>Monthly Trend (Last 6 Months)</Heading>
            <Row style={trendHeader}>
              <Column><Text style={trendLabel}>Month</Text></Column>
              <Column style={{ textAlign: 'center' as const }}><Text style={trendLabel}>Income</Text></Column>
              <Column style={{ textAlign: 'right' as const }}><Text style={trendLabel}>Spending</Text></Column>
            </Row>
            {monthlyTrend.slice(-6).map((m) => (
              <Row key={m.month} style={trendRow}>
                <Column><Text style={trendCell}>{m.month}</Text></Column>
                <Column style={{ textAlign: 'center' as const }}>
                  <Text style={{ ...trendCell, color: '#16a34a' }}>{fmt(m.income)}</Text>
                </Column>
                <Column style={{ textAlign: 'right' as const }}>
                  <Text style={{ ...trendCell, color: '#dc2626' }}>{fmt(m.spending)}</Text>
                </Column>
              </Row>
            ))}
          </Section>

          <Hr style={divider} />

          {/* Footer */}
          <Section>
            <Text style={footer}>
              This report was generated automatically by Finance Hub. Log in to view full details and charts.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}

export default FinanceReport

// ─── Styles ───────────────────────────────────────────────────────────────────

const body = { backgroundColor: '#f9fafb', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' }
const container = { maxWidth: '600px', margin: '40px auto', backgroundColor: '#ffffff', borderRadius: '16px', overflow: 'hidden', border: '1px solid #e5e7eb' }
const header = { backgroundColor: '#4f46e5', padding: '32px 40px' }
const headerTitle = { color: '#ffffff', fontSize: '24px', fontWeight: '700', margin: '0 0 4px' }
const headerSubtitle = { color: '#c7d2fe', fontSize: '14px', margin: 0 }
const cardSection = { padding: '24px 40px 0' }
const card = { backgroundColor: '#f9fafb', borderRadius: '12px', padding: '16px', textAlign: 'center' as const, margin: '0 6px' }
const cardLabel = { fontSize: '11px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' as const, letterSpacing: '0.05em', margin: '0 0 4px' }
const cardValue = { fontSize: '22px', fontWeight: '700', margin: 0 }
const alertSection = { margin: '20px 40px 0', padding: '12px 16px', borderRadius: '10px', border: '1px solid' }
const alertText = { margin: 0, fontSize: '14px', fontWeight: '500' }
const divider = { borderColor: '#f3f4f6', margin: '24px 40px' }
const sectionTitle = { fontSize: '16px', fontWeight: '600', color: '#111827', margin: '0 40px 12px', padding: 0 }
const categoryRow = { padding: '6px 40px' }
const categoryName = { fontSize: '14px', color: '#374151', margin: 0 }
const categoryAmount = { fontSize: '14px', fontWeight: '600', color: '#111827', margin: 0, textAlign: 'right' as const }
const trendHeader = { padding: '0 40px 4px', borderBottom: '1px solid #f3f4f6' }
const trendLabel = { fontSize: '11px', fontWeight: '600', color: '#9ca3af', textTransform: 'uppercase' as const, margin: 0 }
const trendRow = { padding: '8px 40px' }
const trendCell = { fontSize: '13px', color: '#374151', margin: 0 }
const footer = { fontSize: '12px', color: '#9ca3af', textAlign: 'center' as const, padding: '0 40px 24px', margin: 0 }
