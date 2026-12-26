import { createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import { SendInvoiceDialog } from './send-invoice-dialog'

// A server render leaves out an open dialog and the tab that is not selected.
const show = vi.hoisted(() => ({ children }: { children: ReactNode }) => children)
vi.mock('@/components/ui/dialog', async (original) => ({
  ...(await original<typeof import('@/components/ui/dialog')>()),
  DialogContent: show,
}))
vi.mock('@/components/ui/tabs', async (original) => ({
  ...(await original<typeof import('@/components/ui/tabs')>()),
  TabsContent: show,
}))

const dialog = (kind: 'invoice' | 'estimate') =>
  renderToStaticMarkup(
    createElement(SendInvoiceDialog, {
      kind,
      open: true,
      onOpenChange: () => {},
      invoiceId: 'document-1',
      invoiceNumber: 'DOC-0001',
      defaultEmail: 'billing@harborlane.example',
      businessName: 'Fieldstone Digital',
      amountDue: 4500,
      currency: 'USD',
      dueDate: '2027-01-25',
    }),
  )

it('writes an estimate email that does not ask for payment', () => {
  const html = dialog('estimate')
  expect(html).toContain('Estimated total: $4,500.00\nValid until: January 25, 2027')
  expect(html).toContain('Valid until January 25, 2027')
  expect(html).not.toMatch(/invoice|\bdue\b/i)
})

it('writes an invoice email with the amount due and its due date', () => {
  const html = dialog('invoice')
  expect(html).toContain('Amount due: $4,500.00\nDue date: January 25, 2027')
  expect(html).toContain('Due January 25, 2027')
  expect(html).not.toMatch(/estimate|valid until/i)
})
