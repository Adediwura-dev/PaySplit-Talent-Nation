import { z } from 'zod'
import { parseNaira } from '@/lib/money'
import { RULE_LIMITS, ruleValueError } from '@/lib/split'

/**
 * Create / Edit Split Rule form. Money is typed in naira and converted to kobo on submit
 * (`parseNaira`); percentages allow 2 decimals. The salary cap needs the other rules, so it is
 * checked in the form with `allocationRoom`, not here.
 */
export const ruleSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Give the rule a name')
      .max(RULE_LIMITS.nameMaxLength, `Keep it under ${RULE_LIMITS.nameMaxLength} characters`),
    priority: z
      .string()
      .min(1, 'Choose a priority')
      .refine((v) => {
        const n = Number(v)
        return Number.isInteger(n) && n >= RULE_LIMITS.priority.min && n <= RULE_LIMITS.priority.max
      }, 'Priority must be a whole number from 1 to 100'),
    destinationType: z.enum(['wallet', 'beneficiary']),
    destinationId: z.string().min(1, 'Choose where the money goes'),
    method: z.enum(['fixed', 'percentage']),
    /** Naira text for `fixed`, percent text for `percentage`. */
    value: z.string().trim(),
  })
  .superRefine((v, ctx) => {
    if (v.method === 'fixed') {
      const kobo = parseNaira(v.value)
      if (kobo === null || kobo <= 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['value'],
          message: 'Enter an amount greater than ₦0',
        })
        return
      }
      const error = ruleValueError('fixed', kobo)
      if (error) ctx.addIssue({ code: 'custom', path: ['value'], message: error })
      return
    }
    if (v.value === '' || !/^\d+(\.\d{1,2})?$/.test(v.value)) {
      ctx.addIssue({
        code: 'custom',
        path: ['value'],
        message:
          v.value && /^\d+(\.\d+)?$/.test(v.value)
            ? 'Use at most 2 decimal places'
            : 'Enter a percentage greater than 0',
      })
      return
    }
    const percent = Number(v.value)
    if (percent <= 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['value'],
        message: 'Enter a percentage greater than 0',
      })
      return
    }
    const error = ruleValueError('percentage', percent)
    if (error) ctx.addIssue({ code: 'custom', path: ['value'], message: error })
  })

export type RuleFormValues = z.infer<typeof ruleSchema>

/** The numeric rule value the API expects: kobo for fixed, percent for percentage. */
export function ruleValueFromForm(values: Pick<RuleFormValues, 'method' | 'value'>): number {
  return values.method === 'fixed' ? (parseNaira(values.value) ?? 0) : Number(values.value)
}

/** Lowest unused priority (1–100) so new rules never collide with an existing one. */
export function nextFreePriority(used: readonly number[]): number {
  const taken = new Set(used)
  for (let p = RULE_LIMITS.priority.min; p <= RULE_LIMITS.priority.max; p += 1) {
    if (!taken.has(p)) return p
  }
  return RULE_LIMITS.priority.max
}
