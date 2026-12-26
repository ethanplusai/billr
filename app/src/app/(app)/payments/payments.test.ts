import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import { todayISO } from '@/lib/dates'
import PaymentsPage from './page'

const payment = (amount: number, currency: string, voided_at?: string) => ({
  id: String(amount),
  amount,
  currency,
  voided_at,
  payment_date: todayISO(),
  payment_method: 'bank_transfer',
  invoice: { invoice_number: 'INV-0001', client: { name: 'Harbor & Lane' } },
})
const payments = [payment(1000, 'EUR'), payment(500, 'USD'), payment(40, 'usd'), payment(75, 'USD', todayISO())]

// A server render skips the effect that loads the payments, so the page starts
// with its list filled and its loading flag off.
vi.mock('react', async (original) => ({
  ...(await original<typeof import('react')>()),
  useState: (initial: unknown) => {
    const loaded = Array.isArray(initial) ? payments : initial
    return [loaded === true ? false : loaded, () => {}]
  },
}))
vi.mock('@/lib/hooks/use-business', () => ({
  useBusiness: () => ({ currentBusiness: { id: 'business-1', default_currency: 'USD' } }),
}))

it('shows each payment in its own currency and never adds two currencies', () => {
  const html = renderToStaticMarkup(createElement(PaymentsPage))
  expect(html).toContain('+€1,000.00')
  expect(html).toContain('+$500.00')
  // Both cards count the $500 and the $40, not the euros or the voided $75.
  expect(html.match(/\(USD\)<\/p><p[^>]*>\$540\.00</g)).toHaveLength(2)
})
