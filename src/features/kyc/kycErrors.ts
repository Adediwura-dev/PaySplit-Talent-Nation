import type { ApiError } from '@/api/errors'

/** User-facing copy for the business codes the KYC endpoints document (docs/openapi.yaml). */
const messages: Record<string, string> = {
  IDENTITY_NOT_FOUND: 'We could not find a record for that number. Check it and try again.',
  NAME_MISMATCH: 'The name on that ID does not match the name on your PaySplit account.',
  DOB_MISMATCH: 'The date of birth on that ID does not match our records.',
  ID_ALREADY_USED: 'That ID is already linked to another PaySplit account.',
  ATTEMPTS_EXCEEDED:
    'You have reached the daily limit for verification attempts. Try again tomorrow.',
  PROVIDER_UNAVAILABLE:
    'Our verification provider is temporarily unavailable. Please try again shortly.',
  INVALID_DOCUMENT:
    'We could not read that document. Upload a clear, well-lit photo of the whole document.',
  IDENTITY_NOT_COMPLETED: 'Finish the identity step before the liveness check.',
  NO_FACE: "We couldn't detect a face. Make sure your face is fully visible and well lit.",
  NOT_LIVE:
    'The liveness check did not pass. Use a live camera shot rather than a photo of a photo.',
  FACE_MISMATCH: 'The selfie does not match your ID. Try again with better lighting.',
}

export function kycErrorMessage(error: ApiError): string {
  const byCode = messages[error.code]
  if (byCode) return byCode
  if (error.status === 429) return messages.ATTEMPTS_EXCEEDED as string
  if (error.status === 503) return messages.PROVIDER_UNAVAILABLE as string
  if (error.status === 409) return messages.IDENTITY_NOT_COMPLETED as string
  return error.message
}
