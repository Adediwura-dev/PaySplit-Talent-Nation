import type { ApiError } from '@/api/errors'

/** Copy for the run errors the contract and sandbox define. */
export function runErrorMessage(error: ApiError): string {
  switch (error.code) {
    case 'NO_ACTIVE_RULES':
      return 'There are no active rules. Add or resume a split rule first.'
    case 'NOTHING_TO_SPLIT':
      return 'Your salary account is empty, so there is nothing to split.'
    case 'SALARY_ACCOUNT_NOT_ACTIVE':
      return 'Your salary account is not active yet, so nothing can be split.'
    default:
      return error.message
  }
}
