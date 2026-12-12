/** Single source of truth for paths, so links and redirects never drift. */
export const paths = {
  home: '/',
  signIn: '/sign-in',
  signUp: '/sign-up',
  forgotPassword: '/forgot-password',
  dashboard: '/dashboard',
  kyc: '/kyc',
  transactions: '/transactions',
  transaction: (id: string) => `/transactions/${id}`,
  destinations: '/destinations',
  wallet: (id: string) => `/destinations/wallets/${id}`,
  beneficiary: (id: string) => `/destinations/beneficiaries/${id}`,
  splitRules: '/split-rules',
  /** Split Rules with the modal open for this destination (create, or edit its existing rule). */
  splitRuleFor: (type: 'wallet' | 'beneficiary', id: string) =>
    `/split-rules?destination=${type}:${encodeURIComponent(id)}`,
  settings: '/settings',
  notifications: '/notifications',
} as const
