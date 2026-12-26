import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import type { Client, Invoice } from '@/types'
import { PaymentForm } from './payment-form'

it('asks for the amount in the currency of the invoice', () => {
  const invoice = {
    id: 'invoice-1',
    currency: 'EUR',
    total: 250,
    amount_paid: 0,
    balance_due: 250,
    client: { name: 'Harbor & Lane' },
  } as Invoice & { client: Client }
  const html = renderToStaticMarkup(
    createElement(PaymentForm, {
      invoices: [invoice],
      defaultInvoiceId: 'invoice-1',
      onSubmit: vi.fn(),
      onCancel: vi.fn(),
    }),
  )
  expect(html).toContain('>EUR</span>')
  expect(html).not.toContain('$')
})
