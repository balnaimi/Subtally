import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { hostnameFromWebsiteUrl } from '../../lib/siteFavicon'
import { SiteFavicon } from '../SiteFavicon'

export function WebsiteField({
  websiteUrl,
  onChange
}: {
  websiteUrl: string
  onChange: (value: string) => void
}) {
  const { t } = useTranslation()
  const websiteHost = useMemo(() => hostnameFromWebsiteUrl(websiteUrl), [websiteUrl])
  return (
    <div>
      <label className="label" htmlFor="field-website">
        {t('form.website')}
      </label>
      <input
        id="field-website"
        type="text"
        className="input"
        dir="ltr"
        value={websiteUrl}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t('form.websitePlaceholder')}
      />
      {websiteHost ? (
        <div className="mt-s8 row gap-s12 r-lg bordered bg-surface-2 px-s12 py-s8">
          <SiteFavicon websiteUrl={websiteUrl} size="md" />
          <span dir="ltr" className="min-0 truncate fs-12 muted">
            {websiteHost}
          </span>
        </div>
      ) : (
        <p className="mt-s4 fs-12 muted">{t('form.websiteFaviconHint')}</p>
      )}
    </div>
  )
}
