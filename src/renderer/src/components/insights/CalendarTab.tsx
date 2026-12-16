import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { Dispatch, SetStateAction } from 'react'
import {
  addMonths,
  eachDayOfInterval,
  format,
  getDay,
  isSameMonth,
  startOfMonth,
  subMonths,
  type Locale
} from 'date-fns'
import type { SubscriptionListRow } from '../../db/repo'
import { mapSubsDueByDayInMonth, projectedTotalsByMonthIndex } from '../../lib/cashflowProjection'
import { formatMoney, type FormatLocale } from '../../lib/format'
import { chipClass, weekdayHeaderKeys, type CalMode } from './helpers'

export function CalendarTab({
  subs,
  primaryCode,
  locale,
  dateLocale,
  calMode,
  calYear,
  calMonth0,
  setCalMode,
  setCalMonth0,
  setCalYear
}: {
  subs: SubscriptionListRow[]
  primaryCode: string
  locale: FormatLocale
  dateLocale: Locale
  calMode: CalMode
  calYear: number
  calMonth0: number
  setCalMode: Dispatch<SetStateAction<CalMode>>
  setCalMonth0: Dispatch<SetStateAction<number>>
  setCalYear: Dispatch<SetStateAction<number>>
}) {
  const { t } = useTranslation()

  const monthTotals = projectedTotalsByMonthIndex(subs, calYear)
  const byDayMap = mapSubsDueByDayInMonth(subs, calYear, calMonth0)

  const monthAnchor = new Date(calYear, calMonth0, 1)
  const gridStart = startOfMonth(monthAnchor)
  const calStart = new Date(gridStart)
  const lead = getDay(gridStart)
  calStart.setDate(calStart.getDate() - lead)
  const calEnd = new Date(calStart)
  calEnd.setDate(calEnd.getDate() + 41)
  const daysGrid = eachDayOfInterval({ start: calStart, end: calEnd })

  const monthTitle = format(monthAnchor, 'MMMM yyyy', { locale: dateLocale })

  function shiftCalendar(delta: -1 | 1) {
    if (calMode === 'year') {
      setCalYear((y) => y + delta)
      return
    }
    const d =
      delta < 0
        ? subMonths(new Date(calYear, calMonth0, 1), 1)
        : addMonths(new Date(calYear, calMonth0, 1), 1)
    setCalYear(d.getFullYear())
    setCalMonth0(d.getMonth())
  }

  return (
    <div className="stack-s12">
      <div className="panel">
        <div className="panel-head">
          <div className="row row-wrap gap-s6">
            <button
              type="button"
              className={chipClass(calMode === 'year')}
              onClick={() => setCalMode('year')}
            >
              {t('insights.calYear')}
            </button>
            <button
              type="button"
              className={chipClass(calMode === 'month')}
              onClick={() => setCalMode('month')}
            >
              {t('insights.calMonth')}
            </button>
          </div>
          <div className="toolbar">
            <button
              type="button"
              className="btn btn-ghost min-h-s32 px-s8 fs-12"
              onClick={() => shiftCalendar(-1)}
            >
              {t('insights.prev')}
            </button>
            <span className="fs-12 fw-500">
              {calMode === 'year' ? t('insights.yearLabel', { year: calYear }) : monthTitle}
            </span>
            <button
              type="button"
              className="btn btn-ghost min-h-s32 px-s8 fs-12"
              onClick={() => shiftCalendar(1)}
            >
              {t('insights.next')}
            </button>
          </div>
        </div>

        {calMode === 'year' ? (
          <div className="grid-4 p-s12">
            {monthTotals.map((tot, i) => {
              const label = format(new Date(calYear, i, 1), 'MMMM', { locale: dateLocale })
              return (
                <button
                  key={i}
                  type="button"
                  className="cal-day"
                  onClick={() => {
                    setCalMonth0(i)
                    setCalMode('month')
                  }}
                >
                  <p className="fs-12 fw-500">{label}</p>
                  <p className="mt-s2 fs-14 fw-700">{formatMoney(tot, primaryCode, locale)}</p>
                </button>
              )
            })}
          </div>
        ) : (
          <div className="p-s8">
            <p className="mb-s8 px-s4 fs-11 muted">{t('insights.monthGridHint')}</p>
            <div className="cal-grid gap-s2 center-text fs-10 fw-500 muted">
              {weekdayHeaderKeys().map((k) => (
                <div key={k} className="py-s2">
                  {t(`insights.weekday.${k}`)}
                </div>
              ))}
            </div>
            <div className="cal-grid gap-s2">
              {daysGrid.map((d) => {
                const iso = format(d, 'yyyy-MM-dd')
                const inMonth = isSameMonth(d, monthAnchor)
                const entries = byDayMap.get(iso) ?? []
                const hasDue = entries.length > 0
                return (
                  <div
                    key={iso}
                    className={`cal-day cal-day-compact ${inMonth ? '' : 'cal-day-outside'} ${hasDue ? 'cal-day-due' : ''}`}
                  >
                    <div className="fw-600">{format(d, 'd')}</div>
                    <ul className="mt-s2 stack-s0">
                      {entries.slice(0, 2).map((e) => (
                        <li key={`${e.subId}-${e.title}`} className="truncate leading-tight">
                          <Link className="tone-success hover-underline" to={`/sub/${e.subId}`}>
                            {e.title}
                          </Link>
                        </li>
                      ))}
                      {entries.length > 2 ? <li className="muted">+{entries.length - 2}</li> : null}
                    </ul>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
