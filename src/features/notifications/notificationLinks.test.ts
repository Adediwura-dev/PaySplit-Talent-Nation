import { notificationFixture } from '@/features/dashboard/dashboardFixtures'
import { notificationLink } from './notificationLinks'

describe('notificationLink', () => {
  it('links a salary credit to its receipt', () => {
    expect(
      notificationLink(
        notificationFixture({
          type: 'salary_received',
          data: { transactionId: 't1', autoSplit: false },
        }),
      ),
    ).toEqual({ to: '/transactions/t1', label: 'View receipt' })
  })
  it('links split runs to the ledger and onboarding steps to their page', () => {
    expect(
      notificationLink(notificationFixture({ type: 'split_partial', data: { splitRunId: 'r1' } }))
        ?.to,
    ).toBe('/transactions')
    expect(notificationLink(notificationFixture({ data: { nextStep: 'kyc' } }))?.to).toBe('/kyc')
    expect(notificationLink(notificationFixture({ data: { nextStep: 'setup' } }))?.to).toBe(
      '/dashboard',
    )
  })
  it('never guesses when the data carries nothing usable', () => {
    expect(notificationLink(notificationFixture({ type: 'something_new', data: null }))).toBeNull()
    expect(
      notificationLink(notificationFixture({ type: 'something_new', data: { foo: 'bar' } })),
    ).toBeNull()
    expect(
      notificationLink(notificationFixture({ data: { transactionId: 42 as unknown as string } })),
    ).toBeNull()
  })
})
