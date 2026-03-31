import { Resend } from 'resend'

export const resend = new Resend(process.env.RESEND_API_KEY)

export function getReportRecipients(): string[] {
  const env = process.env.REPORT_RECIPIENTS ?? ''
  return env
    .split(',')
    .map((e) => e.trim())
    .filter(Boolean)
}
