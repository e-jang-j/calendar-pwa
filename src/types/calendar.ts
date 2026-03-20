export type CountryCode = 'jp' | 'kr'

export type EventSource = 'user' | CountryCode

export type CalendarDay = {
  date: Date
  isCurrentMonth: boolean
}

export type CalendarCell = CalendarDay

export type CalendarEvent = {
  id: string
  title: string
  startTime: string
  endTime: string
  note: string
}

export type EventFormState = {
  title: string
  startTime: string
  endTime: string
  note: string
}

export type EventDraft = EventFormState

export type HolidayEvent = {
  id: string
  title: string
  country: CountryCode
}

export type DisplayEvent = {
  id: string
  title: string
  startTime: string
  endTime: string
  note: string
  source: EventSource
}

export type EventsByDate = Record<string, CalendarEvent[]>

export type TimeParts = {
  hour: string
  minute: string
}

export type EventRow = {
  id: string
  user_id: string
  date_key: string
  title: string
  start_time: string
  end_time: string
  note: string
  created_at: string
  updated_at: string
}

export type MonthEventCountMap = Record<string, number>
