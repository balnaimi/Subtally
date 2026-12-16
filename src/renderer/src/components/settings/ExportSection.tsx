import { useTranslation } from 'react-i18next'
import { loadSubscriptions } from '../../db/repo'
import { downloadSubscriptionsCsv, downloadSubscriptionsIcs } from '../../lib/tableExport'

export type ExportSectionProps = {
  exportBusy: boolean
  setExportBusy: (busy: boolean) => void
}

export function ExportSection({ exportBusy, setExportBusy }: ExportSectionProps) {
  const { t } = useTranslation()

  async function handleExportCsv() {
    setExportBusy(true)
    try {
      const rows = await loadSubscriptions({})
      downloadSubscriptionsCsv(rows, t)
    } finally {
      setExportBusy(false)
    }
  }

  async function handleExportIcs() {
    setExportBusy(true)
    try {
      const rows = await loadSubscriptions({})
      downloadSubscriptionsIcs(rows, t)
    } finally {
      setExportBusy(false)
    }
  }

  return (
    <section className="card stack-s16">
      <h3 className="fs-16 fw-600">{t('export.csvTitle')}</h3>
      <p className="fs-14 muted">{t('export.csvHint')}</p>
      <div className="export-grid">
        <button
          type="button"
          className="btn btn-primary"
          disabled={exportBusy}
          onClick={() => void handleExportCsv()}
        >
          {t('export.csvButton')}
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={exportBusy}
          onClick={() => void handleExportIcs()}
        >
          {t('export.icsButton')}
        </button>
      </div>
      <p className="fs-12 muted">{t('export.icsHint')}</p>
    </section>
  )
}
