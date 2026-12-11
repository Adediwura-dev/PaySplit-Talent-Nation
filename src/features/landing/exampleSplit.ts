import { formatPercent } from '@/lib/format'
import { formatNaira, kobo, percentOfKobo, subKobo, sumKobo } from '@/lib/money'

const salary = kobo(60_000_000) // ₦600,000
const savings = kobo(15_000_000) // ₦150,000 fixed
const family = kobo(10_000_000) // ₦100,000 fixed
const investPercent = 10
const invest = percentOfKobo(salary, investPercent)
const allocated = sumKobo([savings, family, invest])

/**
 * The illustrative split from the product brief (₦600,000 salary). Computed with the real money
 * helpers so the landing page can never show numbers that do not add up. Not real account data.
 */
export const EXAMPLE = {
  salary: formatNaira(salary),
  allocated: formatNaira(allocated),
  allocatedShare: `${formatPercent(Math.round((allocated / salary) * 100))} of salary`,
  remainder: formatNaira(subKobo(salary, allocated)),
  rows: [
    {
      name: 'Savings wallet',
      method: `Fixed ${formatNaira(savings)}`,
      amount: formatNaira(savings),
      dot: 'bg-brand-600',
    },
    {
      name: 'Family support',
      method: `Fixed ${formatNaira(family)}`,
      amount: formatNaira(family),
      dot: 'bg-gray-900',
    },
    {
      name: 'Investments wallet',
      method: `${investPercent}% of salary`,
      amount: formatNaira(invest),
      dot: 'bg-brand-300',
    },
  ],
}
