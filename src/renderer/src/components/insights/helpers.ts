export type MainTab = 'summary' | 'calendar' | 'history' | 'year'
export type CalMode = 'year' | 'month'
export type HistFilter = 'month' | 'subscription'
export type HistSort = 'desc' | 'asc'

export function weekdayHeaderKeys(): string[] {
  return ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
}

export function chipClass(active: boolean): string {
  return `chip ${active ? 'chip-active' : 'chip-idle'}`
}
