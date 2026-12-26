import { expect, it, vi } from 'vitest'
import { addDaysISO } from '@/lib/dates'
import { createFakeSupabase } from '@/lib/mcp/fake-supabase'
import { ROW_ID } from './action-fixture'

const { createClientMock } = vi.hoisted(() => ({ createClientMock: vi.fn() }))
vi.mock('@/lib/supabase/server', () => ({ createClient: createClientMock }))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))

import { convertEstimateAction } from './estimates'

it.each([14, 0])('makes the invoice due in %i days when those are the client terms', async (payment_terms) => {
  const db = createFakeSupabase({
    'estimates.select': {
      data: { subtotal: 4500, total: 4500, line_items: [], client: { payment_terms } },
      error: null,
    },
    'rpc.convert_estimate_to_invoice': { data: { invoice: { id: 'invoice-1' } }, error: null },
  })
  createClientMock.mockResolvedValue(db)

  await convertEstimateAction(ROW_ID)

  const { p_issue_date, p_due_date } = db.calls.at(-1)?.payload as Record<string, string>
  expect(p_due_date).toBe(addDaysISO(p_issue_date, payment_terms))
})
