import { createElement, type ComponentType } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import type { FieldValues, UseFormProps, UseFormReturn } from 'react-hook-form'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import InvoiceSettingsPage from '@/app/(app)/settings/invoices/page'
import { ClientForm } from '@/components/clients/client-form'
import type { Client } from '@/types'

const state = vi.hoisted(() => ({
  form: undefined as unknown,
  business: {} as Record<string, unknown>,
}))

// A server render skips effects, but the settings page loads its values in one.
vi.mock('react', async (original) => ({
  ...(await original<typeof import('react')>()),
  useEffect: (effect: () => void) => effect(),
}))
// The real form, kept so a test can read the values it would submit.
vi.mock('react-hook-form', async (original) => {
  const actual = await original<typeof import('react-hook-form')>()
  return {
    ...actual,
    useForm: (props: UseFormProps) => (state.form = actual.useForm(props)),
  }
})
vi.mock('next/navigation', () => ({ usePathname: () => '/settings/invoices' }))
vi.mock('@/lib/actions/business', () => ({ updateInvoiceDefaultsAction: vi.fn() }))
vi.mock('@/lib/hooks/use-business', () => ({
  useBusiness: () => ({ currentBusiness: state.business, refreshBusinesses: vi.fn(), isLoading: false }),
}))

function loadedValues<P extends object>(component: ComponentType<P>, props: P) {
  renderToStaticMarkup(createElement(component, props))
  return (state.form as UseFormReturn<FieldValues>).getValues()
}

const clientForm = (client?: Client) =>
  loadedValues(ClientForm, { client, onSubmit: async () => {}, onCancel: () => {} })

beforeEach(() => {
  state.form = undefined
})

describe('payment terms loaded into a form', () => {
  it.each([0, 14])('keeps a client saved with %i days', (days) => {
    const client = { name: 'Harbor & Lane', payment_terms: days } as Client
    expect(clientForm(client).payment_terms).toBe(days)
  })

  it('starts a new client at 30 days', () => {
    expect(clientForm().payment_terms).toBe(30)
  })

  it.each([0, 14])('keeps a business default of %i days', (days) => {
    state.business = { id: 'business-1', default_payment_terms: days }
    expect(loadedValues(InvoiceSettingsPage, {}).default_payment_terms).toBe(days)
  })
})
