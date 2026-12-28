import type { Store } from './hrms'

export function serviceLength(start?: string, end?: string, today = new Date()) {
  const parse = (s?: string) => {
    if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return
    const date = new Date(s + 'T00:00:00Z')
    if (Number.isFinite(date.getTime()) && date.toISOString().startsWith(s)) return date
  }
  const joined = parse(start)
  if (!joined) return 'Joining date unavailable'
  const now = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()))
  const left = parse(end)
  const until = left && left < now ? left : now
  if (until < joined) return joined > now ? 'Not started' : 'Check dates'
  let months = (until.getUTCFullYear() - joined.getUTCFullYear()) * 12 + until.getUTCMonth() - joined.getUTCMonth()
  const lastDay = new Date(Date.UTC(until.getUTCFullYear(), until.getUTCMonth()+1, 0)).getUTCDate()
  if (until.getUTCDate() < Math.min(joined.getUTCDate(), lastDay)) months--
  const unit = (n:number, label:string) => n + ' ' + label + (n === 1 ? '' : 's')
  if (!months) return unit((until.getTime()-joined.getTime())/86400000, 'day')
  const years = Math.floor(months/12)
  return [years && unit(years,'year'), months%12 && unit(months%12,'month')].filter(Boolean).join(' ')
}

export function exitSummary(store: Store, values: string[]) {
  const matches = store.people.filter(p => p.values[1] === values[0])
  if (matches.length > 1) return 'Multiple employees with this name'
  const person = matches[0]
  const details = person?.onboarding ?? store.onboarding.find(r => r.id === person?.onboardingId)?.onboarding
  const designation = person?.values[3] || details?.designation || 'Designation unavailable'
  const end = ['Completed','Approved'].includes(values[6]) ? values[2] : undefined
  return designation + ' · Service: ' + serviceLength(details?.joiningDate, end)
}
