import type { SubscriptionFormValues } from '../../types'

/** Shared value setter passed to the extracted field groups. */
export type SetField = <K extends keyof SubscriptionFormValues>(
  key: K,
  val: SubscriptionFormValues[K]
) => void

/** Primary-currency preview of the typed amount (mirrors the form's memo shape). */
export type PrimaryPreview = {
  primary: number | null
  fxFactor: number | null
  error: string | null
}
