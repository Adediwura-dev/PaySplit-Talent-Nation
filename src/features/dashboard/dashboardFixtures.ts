import type { CashFlow, DashboardSummary } from '@/api/dashboard'
import type { Notification } from '@/api/notifications'
import type { Transaction } from '@/api/transactions'
import type { Onboarding } from '@/api/types'
import type { Wallet } from '@/api/wallets'
import { kobo } from '@/lib/money'

/** Shapes mirror docs/api-samples/dashboard.summary.json (populated) with fake data. */

export function onboardingFixture(overrides: Partial<Onboarding> = {}): Onboarding {
  return {
    emailVerified: true,
    passwordSet: true,
    profileCompleted: true,
    kycStatus: 'approved',
    kyc: { identityStatus: 'passed', livenessStatus: 'passed' },
    setupChecklist: {
      salaryDateSet: false,
      hasWallet: false,
      hasBeneficiary: false,
      hasSplitRule: false,
      completed: false,
    },
    progress: { signupCompleted: true, kycCompleted: true, setupCompleted: false, percent: 67 },
    nextStep: 'setup',
    ...overrides,
  }
}

export function summaryFixture(overrides: Partial<DashboardSummary> = {}): DashboardSummary {
  return {
    firstName: 'Ada',
    tier: 2,
    salaryAccount: {
      status: 'active',
      accountNumber: '0123456789',
      maskedAccountNumber: '******6789',
      bankName: 'Wema bank',
      accounts: [
        { bankName: 'Wema bank', accountNumber: '0123456789', accountName: 'Ada' },
        { bankName: 'Sterling bank', accountNumber: '0123456789', accountName: 'Ada' },
      ],
      actionRequired: null,
      balance: kobo(85_000_000),
      currency: 'NGN',
      accountName: 'Ada Okafor',
    },
    income: {
      employerName: 'Talent Nation',
      monthlyAmount: kobo(85_000_000),
      currency: 'NGN',
      paydayDay: 28,
      paydayLabel: '28th',
      nextPayday: '2026-12-28',
      updatedAt: '2026-12-11T09:21:26.149Z',
    },
    splitAllocation: { amount: kobo(0), activeRules: 0, percentOfSalary: 0 },
    wallets: { total: kobo(0), activeCount: 1, withTargetCount: 1 },
    nextSplitRun: { date: '2026-12-28', fundStatus: 'unavailable' },
    partition: {
      baselineSalary: kobo(85_000_000),
      toWallets: kobo(0),
      toBeneficiaries: kobo(0),
      remaining: kobo(85_000_000),
      remainingPercent: 100,
    },
    unreadNotifications: 2,
    onboarding: onboardingFixture({
      setupChecklist: {
        salaryDateSet: true,
        hasWallet: true,
        hasBeneficiary: false,
        hasSplitRule: false,
        completed: false,
      },
    }),
    ...overrides,
  }
}

/** Fresh account: KYC not started, nothing set up (dashboard-2.png). */
export function emptySummaryFixture(): DashboardSummary {
  return summaryFixture({
    salaryAccount: {
      status: 'not_issued',
      accountNumber: null,
      maskedAccountNumber: null,
      bankName: null,
      accounts: [],
      actionRequired: null,
      balance: kobo(0),
      currency: 'NGN',
      accountName: null,
    },
    income: null,
    wallets: { total: kobo(0), activeCount: 0, withTargetCount: 0 },
    nextSplitRun: { date: null, fundStatus: 'unavailable' },
    partition: {
      baselineSalary: null,
      toWallets: kobo(0),
      toBeneficiaries: kobo(0),
      remaining: kobo(0),
      remainingPercent: 0,
    },
    unreadNotifications: 0,
    onboarding: onboardingFixture({
      kycStatus: 'not_started',
      kyc: { identityStatus: 'pending', livenessStatus: 'pending' },
      progress: { signupCompleted: true, kycCompleted: false, setupCompleted: false, percent: 33 },
      nextStep: 'kyc',
    }),
  })
}

export function cashFlowFixture(): CashFlow {
  return {
    from: '2026-04-01',
    to: '2026-12-11',
    granularity: 'month',
    buckets: [
      {
        period: '2026-10',
        inflow: kobo(85_000_000),
        toWallets: kobo(20_000_000),
        toBeneficiaries: kobo(10_000_000),
        movedBack: kobo(0),
      },
      {
        period: '2026-11',
        inflow: kobo(85_000_000),
        toWallets: kobo(25_000_000),
        toBeneficiaries: kobo(12_000_000),
        movedBack: kobo(0),
      },
      {
        period: '2026-12',
        inflow: kobo(85_000_000),
        toWallets: kobo(0),
        toBeneficiaries: kobo(0),
        movedBack: kobo(0),
      },
    ],
    totals: {
      inflow: kobo(255_000_000),
      toWallets: kobo(45_000_000),
      toBeneficiaries: kobo(22_000_000),
      movedBack: kobo(0),
    },
    monthOverMonth: { current: kobo(85_000_000), previous: kobo(85_000_000), changePercent: 0 },
  }
}

export function transactionFixture(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: 't1',
    reference: 'PAY-20261211-ABC123',
    type: 'salary_credit',
    status: 'success',
    title: 'Transfer from Acme Ltd',
    direction: 'in',
    amount: kobo(85_000_000),
    signedAmount: kobo(85_000_000),
    fee: kobo(0),
    currency: 'NGN',
    category: null,
    destination: { type: 'salary_account', id: null, name: 'Salary Account' },
    narration: 'December salary',
    createdAt: '2026-12-11T09:21:58.272Z',
    completedAt: '2026-12-11T09:21:58.270Z',
    ...overrides,
  }
}

export function walletFixture(overrides: Partial<Wallet> = {}): Wallet {
  return {
    id: 'w1',
    name: 'Dec Trip Fund',
    category: { id: 'c1', name: 'Vacation', slug: 'vacation' },
    accentColor: 'green',
    accentHex: '#22A447',
    targetAmount: kobo(150_000_000),
    balance: kobo(0),
    progressPercent: 0,
    currency: 'NGN',
    createdAt: '2026-12-11T09:21:55.985Z',
    updatedAt: '2026-12-11T09:21:55.985Z',
    ...overrides,
  }
}

export function notificationFixture(overrides: Partial<Notification> = {}): Notification {
  return {
    id: 'n1',
    type: 'kyc_approved',
    title: 'Identity verified',
    body: 'Your identity is verified. Next, set up your salary partitions to start splitting.',
    data: { nextStep: 'setup' },
    read: false,
    readAt: null,
    createdAt: '2026-12-11T08:41:04.570Z',
    ...overrides,
  }
}
