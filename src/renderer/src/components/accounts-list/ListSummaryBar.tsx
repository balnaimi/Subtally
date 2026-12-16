import { useTranslation } from 'react-i18next'

export function ListSummaryBar({
  active,
  dueSoonCount,
  overdueCount
}: {
  active: number
  dueSoonCount: number
  overdueCount: number
}) {
  const { t } = useTranslation()

  return (
    <div className="summary-bar">
      <div className="row row-wrap gap-s12 fs-12 fs-14">
        <span>
          <span className="muted">{t('list.summaryActive')}: </span>
          <span className="fw-600">{active}</span>
        </span>
        <span>
          <span className="muted">{t('list.summaryDueSoon')}: </span>
          <span className="fw-600 tone-warning">{dueSoonCount}</span>
        </span>
        <span>
          <span className="muted">{t('list.summaryOverdue')}: </span>
          <span className="fw-600 tone-danger">{overdueCount}</span>
        </span>
      </div>
    </div>
  )
}
