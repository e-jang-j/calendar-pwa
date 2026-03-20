import type {
  CalendarDay,
  CalendarEvent,
  DisplayEvent,
  EventDraft,
  EventFormState,
  HolidayEvent,
  TimeParts,
} from '../types/calendar'

export const WEEK_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const MONTH_OPTIONS = Array.from({ length: 12 }, (_, index) => index)
export const HOUR_OPTIONS = Array.from({ length: 24 }, (_, index) =>
  `${index}`.padStart(2, '0'),
)
export const MINUTE_OPTIONS = Array.from({ length: 12 }, (_, index) =>
  `${index * 5}`.padStart(2, '0'),
)
export const MAX_PREVIEW_EVENTS = 3
export const DEFAULT_START_TIME = '08:00'
export const DEFAULT_END_TIME = '17:00'

export function getToday() {
  const today = new Date()
  return new Date(today.getFullYear(), today.getMonth(), today.getDate())
}

export function getTodayDate() {
  return getToday()
}

export function getCalendarDays(viewDate: Date) {
  const year = viewDate.getFullYear()
  const month = viewDate.getMonth()
  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)
  const leadingDays = firstDay.getDay()
  const totalDays = lastDay.getDate()
  const trailingDays = (7 - ((leadingDays + totalDays) % 7)) % 7
  const days: CalendarDay[] = []

  for (let index = leadingDays; index > 0; index -= 1) {
    days.push({ date: new Date(year, month, 1 - index), isCurrentMonth: false })
  }

  for (let day = 1; day <= totalDays; day += 1) {
    days.push({ date: new Date(year, month, day), isCurrentMonth: true })
  }

  for (let day = 1; day <= trailingDays; day += 1) {
    days.push({ date: new Date(year, month + 1, day), isCurrentMonth: false })
  }

  return days
}

export function isSameDate(left: Date, right: Date) {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  )
}

export function getDateKey(date: Date) {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function parseDateKey(dateKey: string) {
  const [year, month, day] = dateKey.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function createEmptyDraft(): EventDraft {
  return createEmptyForm()
}

export function createEmptyForm(): EventFormState {
  return {
    title: '',
    startTime: DEFAULT_START_TIME,
    endTime: DEFAULT_END_TIME,
    note: '',
  }
}

export function parseTimeParts(value: string): TimeParts {
  const [hour = '00', minute = '00'] = value.split(':')
  return { hour, minute }
}

export function buildTimeValue(hour: string, minute: string) {
  return `${hour}:${minute}`
}

export function formatTimeRange(startTime: string, endTime: string) {
  if (startTime && endTime) return `${startTime}~${endTime}`
  if (startTime) return `${startTime}~`
  if (endTime) return `~${endTime}`
  return ''
}

export function getMonthLabel(date: Date) {
  return `${date.getFullYear()}년 ${date.getMonth() + 1}월`
}

export function getSelectedDateLabel(date: Date) {
  return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일`
}

export function formatSelectedDateLabel(date: Date) {
  return new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  }).format(date)
}

export function formatCalendarDateLabel(date: Date) {
  return new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date)
}

export function buildYearOptions(currentYear: number) {
  return Array.from({ length: 21 }, (_, index) => currentYear - 10 + index)
}

export function toDisplayEvents(
  holidayEvents: HolidayEvent[],
  userEvents: CalendarEvent[] = [],
): DisplayEvent[] {
  return [
    ...holidayEvents.map((holiday) => ({
      id: holiday.id,
      title: holiday.title,
      startTime: '',
      endTime: '',
      note: '',
      source: holiday.country,
    })),
    ...userEvents.map((event) => ({
      ...event,
      source: 'user' as const,
    })),
  ]
}
