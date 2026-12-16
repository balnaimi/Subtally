import { useTranslation } from 'react-i18next'
import { SUBTALLY_MARK_SRC } from '../lib/publicAssets'

export function LoadingScreen() {
  const { t } = useTranslation()
  return (
    <div className="loading-screen">
      <img className="loading-mark" src={SUBTALLY_MARK_SRC} alt="" decoding="async" />
      <span className="loading-label">{t('common.loading')}</span>
    </div>
  )
}
