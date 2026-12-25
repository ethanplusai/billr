import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { toast } from 'sonner'
import { beforeEach, expect, it, vi } from 'vitest'
import type { InvoiceForm } from '@/components/invoices/invoice-form'
import { createFakeSupabase } from '@/lib/mcp/fake-supabase'
import type { InvoiceFormData } from '@/lib/validations/invoice'
import NewInvoicePage from './page'

type FormProps = Parameters<typeof InvoiceForm>[0]

const page = vi.hoisted(() => ({
  states: [] as unknown[],
  nextState: 0,
  form: undefined as unknown,
  push: vi.fn(),
}))

// A server render skips effects and forgets state, but the page loads in an
// effect and shows the form on a later render.
vi.mock('react', async (original) => ({
  ...(await original<typeof import('react')>()),
  useEffect: (effect: () => void) => effect(),
  useState: (initial: unknown) => {
    const index = page.nextState++
    page.states[index] ??= initial
    return [page.states[index], (value: unknown) => (page.states[index] = value)]
  },
}))
vi.mock('@/components/invoices/invoice-form', () => ({
  InvoiceForm: (props: unknown) => {
    page.form = props
    return null
  },
}))
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: page.push }),
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock('sonner', () => ({ toast: { error: vi.fn() } }))

// The app read the business before INV-0001 was created.
const business = { id: 'business-1', invoice_prefix: 'INV', next_invoice_number: 1 }
vi.mock('@/lib/hooks/use-business', () => ({ useBusiness: () => ({ currentBusiness: business }) }))

const db = createFakeSupabase({
  businesses: { data: { ...business, next_invoice_number: 2 }, error: null },
  'rpc.create_invoice_document': { data: null, error: { message: 'Invoice number already exists' } },
})
vi.mock('@/lib/supabase/client', () => ({ createClient: () => db }))
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => db }))

function render() {
  page.nextState = 0
  renderToStaticMarkup(createElement(NewInvoicePage))
}

async function openForm() {
  await vi.waitFor(() => {
    render()
    expect(page.form).toBeDefined()
  })
  return page.form as FormProps
}

beforeEach(() => {
  page.states = []
  page.form = undefined
})

it('opens with the number the database holds now', async () => {
  expect((await openForm()).business.next_invoice_number).toBe(2)
})

it('says why a save was refused and stays on the form', async () => {
  const { onSubmit } = await openForm()
  await onSubmit(
    {
      client_id: 'client-1',
      invoice_number: 'INV-0001',
      issue_date: '2026-09-22',
      due_date: '2026-10-22',
      currency: 'USD',
      line_items: [{ id: 'line-1', description: 'Consulting', quantity: 1, rate: 250, amount: 250 }],
      subtotal: 250,
      total: 250,
    } as InvoiceFormData,
    'draft',
  )
  expect(toast.error).toHaveBeenCalledWith('Invoice number already exists')
  expect(page.push).not.toHaveBeenCalled()
})
