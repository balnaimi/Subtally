import type { TFunction } from 'i18next'
import type { IntervalUnit } from '../../types'

/** Localised word for one renewal step unit ("months", "years", ...). */
export function renewalStepUnitWord(t: TFunction, iu: IntervalUnit | null, count: number): string {
  if (!iu) return ''
  const keys: Record<IntervalUnit, string> = {
    day: 'detail.renewalStepUnit.day',
    week: 'detail.renewalStepUnit.week',
    month: 'detail.renewalStepUnit.month',
    year: 'detail.renewalStepUnit.year'
  }
  return t(keys[iu], { count })
}
