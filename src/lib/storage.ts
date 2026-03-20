import type { CalendarEvent, EventsByDate } from '../types/calendar'

const STORAGE_KEY = 'calendar-pwa-events'

export type StorageSaveResult =
  | { ok: true }
  | { ok: false; message: string }

function normalizeStoredEvent(value: unknown): CalendarEvent | null {
  if (!value || typeof value !== 'object') return null

  const candidate = value as {
    id?: unknown
    title?: unknown
    time?: unknown
    startTime?: unknown
    endTime?: unknown
    note?: unknown
  }

  if (typeof candidate.id !== 'string' || typeof candidate.title !== 'string') {
    return null
  }

  const legacyTime = typeof candidate.time === 'string' ? candidate.time : ''

  return {
    id: candidate.id,
    title: candidate.title,
    startTime:
      typeof candidate.startTime === 'string' ? candidate.startTime : legacyTime,
    endTime: typeof candidate.endTime === 'string' ? candidate.endTime : '',
    note: typeof candidate.note === 'string' ? candidate.note : '',
  }
}

export function loadStoredEvents(): EventsByDate {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}

    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return {}

    const normalizedEntries = Object.entries(parsed).map(([dateKey, events]) => {
      const safeEvents = Array.isArray(events)
        ? events
            .map((event) => normalizeStoredEvent(event))
            .filter((event): event is CalendarEvent => event !== null)
        : []

      return [dateKey, safeEvents]
    })

    return Object.fromEntries(normalizedEntries)
  } catch {
    return {}
  }
}

export function saveStoredEvents(eventsByDate: EventsByDate): StorageSaveResult {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(eventsByDate))
    return { ok: true }
  } catch {
    return {
      ok: false,
      message: '저장소에 일정을 저장하지 못했습니다. 이 기기에서는 임시로만 유지될 수 있습니다.',
    }
  }
}
