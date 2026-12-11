import type { Profile } from '@/api/users'
import { kobo } from '@/lib/money'
import { onboardingFixture } from '@/features/dashboard/dashboardFixtures'

/** Shape of docs/api-samples/users.me.profile.approved.json with fake values. */
export function profileFixture(overrides: Partial<Profile> = {}): Profile {
  return {
    user: {
      id: 'u1',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
      email: 'user@example.com',
      firstName: 'Ada',
      lastName: 'Okafor',
      phoneNumber: '+2348030000000',
      countryCode: 'NG',
      currencyCode: 'NGN',
      profileImageUrl: null,
      isEmailVerified: true,
      passwordSetAt: '2026-01-01T00:00:00.000Z',
      kycStatus: 'approved',
      isActive: true,
      lastLoginAt: null,
      role: 'user',
    },
    accountId: 'USER12345678',
    memberSince: '2026-01-01T00:00:00.000Z',
    tier: 2,
    namesLocked: true,
    salaryAccount: {
      status: 'active',
      accountNumber: '0123456789',
      maskedAccountNumber: '******6789',
      bankName: 'Wema Bank',
      accountName: 'Ada Okafor',
      balance: kobo(100_000_000),
      currency: 'NGN',
      actionRequired: null,
    },
    income: {
      employerName: 'Talent Nation',
      monthlyAmount: kobo(85_000_000),
      currency: 'NGN',
      paydayDay: 28,
      paydayLabel: '28th',
      nextPayday: '2026-12-28',
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
    security: { passwordLastUpdated: '2026-11-20T10:00:00.000Z' },
    notificationPreferences: {
      preferences: {
        push: {
          salaryReceived: true,
          splitCompleted: true,
          transferUpdates: true,
          accountUpdates: true,
        },
        sms: {
          salaryReceived: true,
          splitCompleted: false,
          transferUpdates: true,
          accountUpdates: true,
        },
        email: {
          salaryReceived: true,
          splitCompleted: true,
          transferUpdates: false,
          accountUpdates: true,
        },
      },
      topics: {
        salaryReceived: 'When your salary arrives.',
        splitCompleted: 'When a split run finishes.',
        transferUpdates: 'When a transfer to a beneficiary settles or fails.',
        accountUpdates: 'Security and account changes.',
      },
      deliveredChannels: ['email'],
    },
    onboarding: onboardingFixture({ kycStatus: 'approved' }),
    ...overrides,
  }
}
