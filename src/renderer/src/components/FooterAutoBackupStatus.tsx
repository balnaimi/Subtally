import { useTranslation } from 'react-i18next'
import { isAutoBackupStatusBusy, type AutoBackupStatusSnapshot } from '../hooks/useAutoBackupStatus'

type Props = {
  status: AutoBackupStatusSnapshot
}

function dotClass(phase: AutoBackupStatusSnapshot['phase']): string {
  if (phase === 'pending' || phase === 'running') {
    return 'sq-s8 grow-0 r-full bg-warning-soft'
  }
  if (phase === 'error') {
    return 'sq-s8 grow-0 r-full bg-danger-soft'
  }
  return 'sq-s8 grow-0 r-full bg-success-soft'
}

function labelKey(phase: AutoBackupStatusSnapshot['phase']): string {
  if (phase === 'pending' || phase === 'running') return 'layout.autoBackupStatusRunning'
  if (phase === 'ok') return 'layout.autoBackupStatusOk'
  if (phase === 'error') return 'layout.autoBackupStatusError'
  return 'layout.autoBackupStatusReady'
}

export function FooterAutoBackupStatus({ status }: Props) {
  const { t } = useTranslation()

  if (status.phase === 'hidden') return null

  const busy = isAutoBackupStatusBusy(status.phase)

  return (
    <span
      className="inline-flex row gap-s6 fs-12 muted"
      title={status.phase === 'error' && status.error ? status.error : undefined}
      aria-live="polite"
    >
      <span className={dotClass(status.phase)} aria-hidden />
      <span className={busy ? 'tone-warning' : undefined}>{t(labelKey(status.phase))}</span>
    </span>
  )
}
