import {
  type ChangeEvent,
  type FormEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
  type TouchEvent,
  type WheelEvent,
} from 'react'
import './App.css'
import { validateScheduleDraft } from './lib/validation'

const WEEK_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const SWIPE_THRESHOLD = 50
const WHEEL_THRESHOLD = 70
const WHEEL_RESET_MS = 220
const NAVIGATION_COOLDOWN_MS = 160
const MONTH_OPTIONS = Array.from({ length: 12 }, (_, index) => index)
const HOUR_OPTIONS = Array.from({ length: 24 }, (_, index) =>
  `${index}`.padStart(2, '0'),
)
const MINUTE_OPTIONS = Array.from({ length: 12 }, (_, index) =>
  `${index * 5}`.padStart(2, '0'),
)
const STORAGE_KEY = 'calendar-pwa-events'
const MAX_PREVIEW_EVENTS = 3
const DEFAULT_START_TIME = '08:00'
const DEFAULT_END_TIME = '17:00'

const japaneseHolidayCache = new Map<number, Map<string, HolidayEvent[]>>()
const koreanHolidayCache = new Map<number, Map<string, HolidayEvent[]>>()
const koreanLunarFormatter = new Intl.DateTimeFormat('ko-KR-u-ca-chinese', {
  month: 'numeric',
  day: 'numeric',
})

type CalendarCell = {
  date: Date
  isCurrentMonth: boolean
}

type CalendarEvent = {
  id: string
  title: string
  startTime: string
  endTime: string
  note: string
}

type EventDraft = {
  title: string
  startTime: string
  endTime: string
  note: string
}

type HolidayEvent = {
  id: string
  title: string
  country: 'jp' | 'kr'
}

type DisplayEvent = {
  id: string
  title: string
  startTime: string
  endTime: string
  note: string
  source: 'user' | 'jp' | 'kr'
}

function getCalendarDays(viewDate: Date) {
  const year = viewDate.getFullYear()
  const month = viewDate.getMonth()
  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)
  const leadingDays = firstDay.getDay()
  const totalDays = lastDay.getDate()
  const trailingDays = (7 - ((leadingDays + totalDays) % 7)) % 7
  const days: CalendarCell[] = []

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

function isSameDate(left: Date, right: Date) {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  )
}

function getDateKey(date: Date) {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${year}-${month}-${day}`
}

function parseDateKey(dateKey: string) {
  const [year, month, day] = dateKey.split('-').map(Number)
  return new Date(year, month - 1, day)
}

function createEmptyDraft(): EventDraft {
  return {
    title: '',
    startTime: DEFAULT_START_TIME,
    endTime: DEFAULT_END_TIME,
    note: '',
  }
}

function parseTimeParts(value: string) {
  const [hour = '00', minute = '00'] = value.split(':')
  return { hour, minute }
}

function buildTimeValue(hour: string, minute: string) {
  return `${hour}:${minute}`
}

function formatTimeRange(startTime: string, endTime: string) {
  if (startTime && endTime) return `${startTime}~${endTime}`
  if (startTime) return `${startTime}~`
  if (endTime) return `~${endTime}`
  return ''
}

function getNthMonday(year: number, monthIndex: number, nth: number) {
  const firstDay = new Date(year, monthIndex, 1)
  const firstMondayOffset = (8 - firstDay.getDay()) % 7
  return 1 + firstMondayOffset + (nth - 1) * 7
}

function getVernalEquinoxDay(year: number) {
  return Math.floor(20.8431 + 0.242194 * (year - 1980)) - Math.floor((year - 1980) / 4)
}

function getAutumnEquinoxDay(year: number) {
  return Math.floor(23.2488 + 0.242194 * (year - 1980)) - Math.floor((year - 1980) / 4)
}

function appendHoliday(
  map: Map<string, HolidayEvent[]>,
  date: Date,
  title: string,
  country: 'jp' | 'kr',
) {
  const key = getDateKey(date)
  const current = map.get(key) ?? []

  if (current.some((holiday) => holiday.title === title && holiday.country === country)) {
    return
  }

  current.push({ id: `${country}-${key}-${title}`, title, country })
  map.set(key, current)
}

function getLunarMonthDay(date: Date) {
  const parts = koreanLunarFormatter.formatToParts(date)
  const month = Number(parts.find((part) => part.type === 'month')?.value ?? '0')
  const day = Number(parts.find((part) => part.type === 'day')?.value ?? '0')
  return { month, day }
}

function buildJapaneseHolidayMap(year: number) {
  const holidays = new Map<string, HolidayEvent[]>()
  const addHoliday = (monthIndex: number, day: number, name: string) => {
    appendHoliday(holidays, new Date(year, monthIndex, day), `(日)${name}`, 'jp')
  }

  addHoliday(0, 1, '元日')
  addHoliday(0, year >= 2000 ? getNthMonday(year, 0, 2) : 15, '成人の日')
  addHoliday(1, 11, '建国記念の日')
  if (year >= 2020) addHoliday(1, 23, '天皇誕生日')
  addHoliday(2, getVernalEquinoxDay(year), '春分の日')
  addHoliday(3, 29, '昭和の日')
  addHoliday(4, 3, '憲法記念日')
  addHoliday(4, 4, 'みどりの日')
  addHoliday(4, 5, 'こどもの日')

  if (year === 2020) {
    addHoliday(6, 23, '海の日')
    addHoliday(7, 10, '山の日')
    addHoliday(9, 24, 'スポーツの日')
  } else if (year === 2021) {
    addHoliday(6, 22, '海の日')
    addHoliday(7, 8, '山の日')
    addHoliday(6, 23, 'スポーツの日')
  } else {
    addHoliday(6, getNthMonday(year, 6, 3), '海の日')
    addHoliday(7, 11, '山の日')
    addHoliday(9, getNthMonday(year, 9, 2), 'スポーツの日')
  }

  addHoliday(8, getNthMonday(year, 8, 3), '敬老の日')
  addHoliday(8, getAutumnEquinoxDay(year), '秋分の日')
  addHoliday(10, 3, '文化の日')
  addHoliday(10, 23, '勤労感謝の日')

  if (year >= 1985) {
    const cursor = new Date(year, 0, 2)
    while (cursor.getFullYear() === year) {
      const previous = new Date(year, cursor.getMonth(), cursor.getDate() - 1)
      const next = new Date(year, cursor.getMonth(), cursor.getDate() + 1)
      const currentKey = getDateKey(cursor)

      if (
        cursor.getDay() !== 0 &&
        holidays.has(getDateKey(previous)) &&
        holidays.has(getDateKey(next)) &&
        !holidays.has(currentKey)
      ) {
        appendHoliday(holidays, new Date(cursor), '(日)国民の休日', 'jp')
      }
      cursor.setDate(cursor.getDate() + 1)
    }
  }

  if (year >= 1973) {
    const holidayDates = [...holidays.keys()]
      .map((value) => parseDateKey(value))
      .sort((left, right) => left.getTime() - right.getTime())

    for (const holidayDate of holidayDates) {
      if (holidayDate.getDay() !== 0) continue

      const substituteDate = new Date(holidayDate)
      do {
        substituteDate.setDate(substituteDate.getDate() + 1)
      } while (holidays.has(getDateKey(substituteDate)))

      appendHoliday(holidays, substituteDate, '(日)振替休日', 'jp')
    }
  }

  return holidays
}

function buildKoreanHolidayMap(year: number) {
  const holidays = new Map<string, HolidayEvent[]>()
  const addHoliday = (date: Date, name: string) => {
    appendHoliday(holidays, date, `(한)${name}`, 'kr')
  }

  addHoliday(new Date(year, 0, 1), '신정')
  addHoliday(new Date(year, 2, 1), '삼일절')
  addHoliday(new Date(year, 4, 5), '어린이날')
  addHoliday(new Date(year, 5, 6), '현충일')
  addHoliday(new Date(year, 7, 15), '광복절')
  addHoliday(new Date(year, 9, 3), '개천절')
  addHoliday(new Date(year, 9, 9), '한글날')
  addHoliday(new Date(year, 11, 25), '크리스마스')

  const lunarHolidayAnchors = [
    { month: 1, day: 1, name: '설날', offsets: [-1, 0, 1] },
    { month: 4, day: 8, name: '부처님오신날', offsets: [0] },
    { month: 8, day: 15, name: '추석', offsets: [-1, 0, 1] },
  ]

  const cursor = new Date(year, 0, 1)
  while (cursor.getFullYear() === year) {
    const lunar = getLunarMonthDay(cursor)

    for (const anchor of lunarHolidayAnchors) {
      if (lunar.month !== anchor.month || lunar.day !== anchor.day) continue

      for (const offset of anchor.offsets) {
        const holidayDate = new Date(cursor)
        holidayDate.setDate(holidayDate.getDate() + offset)
        if (holidayDate.getFullYear() === year) addHoliday(holidayDate, anchor.name)
      }
    }

    cursor.setDate(cursor.getDate() + 1)
  }

  const substituteTargets = new Set([
    '(한)삼일절',
    '(한)어린이날',
    '(한)광복절',
    '(한)개천절',
    '(한)한글날',
    '(한)설날',
    '(한)부처님오신날',
    '(한)추석',
    '(한)크리스마스',
  ])

  const holidayDates = [...holidays.keys()]
    .map((value) => parseDateKey(value))
    .sort((left, right) => left.getTime() - right.getTime())

  for (const holidayDate of holidayDates) {
    const holidayEntries = holidays.get(getDateKey(holidayDate)) ?? []
    const hasEligibleHoliday = holidayEntries.some((holiday) =>
      substituteTargets.has(holiday.title),
    )
    const needsSubstitute = holidayDate.getDay() === 0 || holidayDate.getDay() === 6

    if (!hasEligibleHoliday || !needsSubstitute) continue

    const substituteDate = new Date(holidayDate)
    do {
      substituteDate.setDate(substituteDate.getDate() + 1)
    } while (
      substituteDate.getFullYear() === year &&
      holidays.has(getDateKey(substituteDate))
    )

    if (substituteDate.getFullYear() === year) {
      appendHoliday(holidays, substituteDate, '(한)대체공휴일', 'kr')
    }
  }

  return holidays
}

function getHolidayEvents(date: Date) {
  const year = date.getFullYear()

  if (!japaneseHolidayCache.has(year)) {
    japaneseHolidayCache.set(year, buildJapaneseHolidayMap(year))
  }
  if (!koreanHolidayCache.has(year)) {
    koreanHolidayCache.set(year, buildKoreanHolidayMap(year))
  }

  const key = getDateKey(date)
  return [
    ...(japaneseHolidayCache.get(year)?.get(key) ?? []),
    ...(koreanHolidayCache.get(year)?.get(key) ?? []),
  ]
}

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

function loadStoredEvents(): Record<string, CalendarEvent[]> {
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

function App() {
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date()
    return new Date(today.getFullYear(), today.getMonth(), today.getDate())
  })
  const [currentMonth, setCurrentMonth] = useState(
    () => new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1),
  )
  const [draft, setDraft] = useState<EventDraft>(() => createEmptyDraft())
  const [editingEventId, setEditingEventId] = useState<string | null>(null)
  const [formError, setFormError] = useState('')
  const [eventsByDate, setEventsByDate] = useState<Record<string, CalendarEvent[]>>(
    () => loadStoredEvents(),
  )
  const touchStartYRef = useRef<number | null>(null)
  const touchStartXRef = useRef<number | null>(null)
  const lastNavigationTimeRef = useRef(0)
  const wheelDeltaAccumulatorRef = useRef(0)
  const wheelResetTimeoutRef = useRef<number | null>(null)
  const lastWheelDirectionRef = useRef<-1 | 1 | null>(null)

  const today = new Date()
  const selectedDateKey = getDateKey(selectedDate)
  const calendarDays = useMemo(() => getCalendarDays(currentMonth), [currentMonth])
  const currentYear = currentMonth.getFullYear()
  const currentMonthIndex = currentMonth.getMonth()
  const yearOptions = Array.from({ length: 21 }, (_, index) => currentYear - 10 + index)

  const selectedDateLabel = new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  }).format(selectedDate)

  const selectedDateEvents: DisplayEvent[] = [
    ...getHolidayEvents(selectedDate).map((holiday) => ({
      id: holiday.id,
      title: holiday.title,
      startTime: '',
      endTime: '',
      note: '',
      source: holiday.country,
    })),
    ...(eventsByDate[selectedDateKey] ?? []).map((event) => ({
      ...event,
      source: 'user' as const,
    })),
  ]

  const isEditing = editingEventId !== null
  const startTimeParts = parseTimeParts(draft.startTime)
  const endTimeParts = parseTimeParts(draft.endTime)

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(eventsByDate))
  }, [eventsByDate])

  useEffect(() => {
    return () => {
      if (wheelResetTimeoutRef.current !== null) {
        window.clearTimeout(wheelResetTimeoutRef.current)
      }
    }
  }, [])

  const canNavigateMonth = () => {
    const now = Date.now()
    if (now - lastNavigationTimeRef.current < NAVIGATION_COOLDOWN_MS) return false
    lastNavigationTimeRef.current = now
    return true
  }

  const changeMonth = (direction: -1 | 1) => {
    setCurrentMonth(
      (date) => new Date(date.getFullYear(), date.getMonth() + direction, 1),
    )
  }

  const handlePreviousMonth = () => changeMonth(-1)
  const handleNextMonth = () => changeMonth(1)

  const handleToday = () => {
    const nextToday = new Date()
    const normalizedToday = new Date(
      nextToday.getFullYear(),
      nextToday.getMonth(),
      nextToday.getDate(),
    )

    setSelectedDate(normalizedToday)
    setCurrentMonth(
      new Date(normalizedToday.getFullYear(), normalizedToday.getMonth(), 1),
    )
  }

  const handleSelectDate = (date: Date) => {
    setSelectedDate(date)
    setCurrentMonth(new Date(date.getFullYear(), date.getMonth(), 1))
  }

  const handleYearChange = (event: ChangeEvent<HTMLSelectElement>) => {
    setCurrentMonth(new Date(Number(event.target.value), currentMonthIndex, 1))
  }

  const handleMonthChange = (event: ChangeEvent<HTMLSelectElement>) => {
    setCurrentMonth(new Date(currentYear, Number(event.target.value), 1))
  }

  const handleDraftFieldChange = (field: keyof EventDraft, value: string) => {
    setDraft((currentDraft) => ({ ...currentDraft, [field]: value }))
    setFormError('')
  }

  const handleTimePartChange = (
    field: 'startTime' | 'endTime',
    part: 'hour' | 'minute',
    value: string,
  ) => {
    setDraft((currentDraft) => {
      const currentParts = parseTimeParts(currentDraft[field])
      const nextHour = part === 'hour' ? value : currentParts.hour
      const nextMinute = part === 'minute' ? value : currentParts.minute

      return { ...currentDraft, [field]: buildTimeValue(nextHour, nextMinute) }
    })
    setFormError('')
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const title = draft.title.trim()
    const note = draft.note.trim()
    const validationError = validateScheduleDraft({
      title,
      startTime: draft.startTime,
      endTime: draft.endTime,
    })

    if (validationError) {
      setFormError(validationError)
      return
    }

    setFormError('')

    setEventsByDate((currentEvents) => {
      if (editingEventId) {
        return {
          ...currentEvents,
          [selectedDateKey]: (currentEvents[selectedDateKey] ?? []).map((calendarEvent) =>
            calendarEvent.id === editingEventId
              ? {
                  ...calendarEvent,
                  title,
                  startTime: draft.startTime,
                  endTime: draft.endTime,
                  note,
                }
              : calendarEvent,
          ),
        }
      }

      const nextEvent: CalendarEvent = {
        id: `${selectedDateKey}-${Date.now()}`,
        title,
        startTime: draft.startTime,
        endTime: draft.endTime,
        note,
      }

      return {
        ...currentEvents,
        [selectedDateKey]: [...(currentEvents[selectedDateKey] ?? []), nextEvent],
      }
    })

    setDraft(createEmptyDraft())
    setEditingEventId(null)
  }

  const handleDeleteEvent = (eventId: string) => {
    setEventsByDate((currentEvents) => {
      const remainingEvents = (currentEvents[selectedDateKey] ?? []).filter(
        (calendarEvent) => calendarEvent.id !== eventId,
      )

      if (remainingEvents.length === 0) {
        const { [selectedDateKey]: _removed, ...rest } = currentEvents
        return rest
      }

      return { ...currentEvents, [selectedDateKey]: remainingEvents }
    })

    if (editingEventId === eventId) {
      setEditingEventId(null)
      setFormError('')
      setDraft(createEmptyDraft())
    }
  }

  const handleStartEdit = (eventId: string) => {
    const targetEvent = (eventsByDate[selectedDateKey] ?? []).find(
      (calendarEvent) => calendarEvent.id === eventId,
    )

    if (!targetEvent) return

    setEditingEventId(eventId)
    setFormError('')
    setDraft({
      title: targetEvent.title,
      startTime: targetEvent.startTime,
      endTime: targetEvent.endTime,
      note: targetEvent.note,
    })
  }

  const handleCancelEdit = () => {
    setEditingEventId(null)
    setFormError('')
    setDraft(createEmptyDraft())
  }

  const handleWheel = (event: WheelEvent<HTMLElement>) => {
    if (Math.abs(event.deltaY) < Math.abs(event.deltaX)) return

    event.preventDefault()

    if (wheelResetTimeoutRef.current !== null) {
      window.clearTimeout(wheelResetTimeoutRef.current)
    }

    const normalizedDeltaY =
      event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY
    const direction: -1 | 1 = normalizedDeltaY > 0 ? 1 : -1

    if (
      lastWheelDirectionRef.current !== null &&
      lastWheelDirectionRef.current !== direction
    ) {
      wheelDeltaAccumulatorRef.current = 0
    }

    lastWheelDirectionRef.current = direction
    wheelDeltaAccumulatorRef.current += normalizedDeltaY
    wheelResetTimeoutRef.current = window.setTimeout(() => {
      wheelDeltaAccumulatorRef.current = 0
      wheelResetTimeoutRef.current = null
      lastWheelDirectionRef.current = null
    }, WHEEL_RESET_MS)

    if (Math.abs(wheelDeltaAccumulatorRef.current) < WHEEL_THRESHOLD) return
    if (!canNavigateMonth()) return

    changeMonth(direction)
    wheelDeltaAccumulatorRef.current =
      direction * Math.max(0, Math.abs(wheelDeltaAccumulatorRef.current) - WHEEL_THRESHOLD)
  }

  const handleTouchStart = (event: TouchEvent<HTMLElement>) => {
    const touch = event.touches[0]
    touchStartXRef.current = touch.clientX
    touchStartYRef.current = touch.clientY
  }

  const handleTouchEnd = (event: TouchEvent<HTMLElement>) => {
    if (touchStartXRef.current === null || touchStartYRef.current === null) return

    const touch = event.changedTouches[0]
    const deltaX = touch.clientX - touchStartXRef.current
    const deltaY = touch.clientY - touchStartYRef.current

    touchStartXRef.current = null
    touchStartYRef.current = null

    if (
      Math.abs(deltaY) < SWIPE_THRESHOLD ||
      Math.abs(deltaY) < Math.abs(deltaX) ||
      !canNavigateMonth()
    ) {
      return
    }

    if (deltaY < 0) {
      changeMonth(1)
      return
    }

    changeMonth(-1)
  }

  return (
    <main className="calendar-app">
      <section
        className="calendar-card"
        aria-label="Monthly calendar"
        onWheel={handleWheel}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <header className="calendar-header">
          <div className="calendar-heading">
            <h1>
              <label className="calendar-title-control">
                <span className="sr-only">Year</span>
                <select
                  className="calendar-title-select"
                  value={currentYear}
                  onChange={handleYearChange}
                  aria-label="Select year"
                >
                  {yearOptions.map((year) => (
                    <option key={year} value={year}>
                      {year}년
                    </option>
                  ))}
                </select>
              </label>
              <label className="calendar-title-control">
                <span className="sr-only">Month</span>
                <select
                  className="calendar-title-select"
                  value={currentMonthIndex}
                  onChange={handleMonthChange}
                  aria-label="Select month"
                >
                  {MONTH_OPTIONS.map((month) => (
                    <option key={month} value={month}>
                      {month + 1}월
                    </option>
                  ))}
                </select>
              </label>
            </h1>
          </div>
          <div className="calendar-actions" aria-label="Calendar actions">
            <button type="button" onClick={handlePreviousMonth} aria-label="Previous month">
              {'<'}
            </button>
            <button type="button" onClick={handleToday}>
              Today
            </button>
            <button type="button" onClick={handleNextMonth} aria-label="Next month">
              {'>'}
            </button>
          </div>
        </header>

        <div className="calendar-grid calendar-weekdays" aria-hidden="true">
          {WEEK_DAYS.map((day, index) => (
            <div
              key={day}
              className={[
                'calendar-weekday',
                index === 0 ? 'is-sunday' : '',
                index === 6 ? 'is-saturday' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              {day}
            </div>
          ))}
        </div>

        <div className="calendar-grid">
          {calendarDays.map(({ date, isCurrentMonth }) => {
            const isToday = isSameDate(date, today)
            const isSelected = isSameDate(date, selectedDate)
            const dayOfWeek = date.getDay()
            const holidayEvents = getHolidayEvents(date)
            const isHoliday = holidayEvents.length > 0
            const dateKey = getDateKey(date)
            const dayItems: DisplayEvent[] = [
              ...holidayEvents.map((holiday) => ({
                id: holiday.id,
                title: holiday.title,
                startTime: '',
                endTime: '',
                note: '',
                source: holiday.country,
              })),
              ...(eventsByDate[dateKey] ?? []).map((event) => ({
                ...event,
                source: 'user' as const,
              })),
            ]
            const previewEvents = dayItems.slice(0, MAX_PREVIEW_EVENTS)
            const hiddenCount = dayItems.length - previewEvents.length
            const dateLabel = new Intl.DateTimeFormat('ko-KR', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            }).format(date)

            return (
              <button
                key={date.toISOString()}
                type="button"
                className={[
                  'calendar-day',
                  isCurrentMonth ? '' : 'is-muted',
                  dayOfWeek === 0 ? 'is-sunday' : '',
                  dayOfWeek === 6 ? 'is-saturday' : '',
                  isHoliday ? 'is-holiday' : '',
                  isToday ? 'is-today' : '',
                  isSelected ? 'is-selected' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => handleSelectDate(date)}
                aria-current={isToday ? 'date' : undefined}
                aria-pressed={isSelected}
                aria-label={dateLabel}
              >
                <div className="calendar-day-top">
                  {hiddenCount > 0 ? (
                    <span className="calendar-event-count">+{hiddenCount}</span>
                  ) : (
                    <span className="calendar-event-count is-empty"></span>
                  )}
                  <span className="calendar-date">{date.getDate()}</span>
                </div>
                <div className="calendar-event-preview-list" aria-hidden="true">
                  {previewEvents.map((calendarEvent) => (
                    <span
                      key={calendarEvent.id}
                      className={[
                        'calendar-event-preview',
                        calendarEvent.source !== 'user' ? 'is-holiday' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                    >
                      {calendarEvent.title}
                    </span>
                  ))}
                </div>
              </button>
            )
          })}
        </div>
      </section>

      <section className="schedule-card" aria-label="Schedule editor">
        <h2>{selectedDateLabel}</h2>
        <form className="schedule-form" onSubmit={handleSubmit}>
          {isEditing ? (
            <p className="schedule-editing">현재 일정 수정 중</p>
          ) : null}
          {formError ? (
            <p className="schedule-error" role="alert">
              {formError}
            </p>
          ) : null}
          <input
            type="text"
            value={draft.title}
            onChange={(event) => handleDraftFieldChange('title', event.target.value)}
            placeholder="일정 제목"
            aria-label="일정 제목"
          />
          <div className="schedule-time-row">
            <div className="schedule-time-picker">
              <select
                value={startTimeParts.hour}
                onChange={(event) =>
                  handleTimePartChange('startTime', 'hour', event.target.value)
                }
                aria-label="시작 시"
              >
                {HOUR_OPTIONS.map((hour) => (
                  <option key={hour} value={hour}>
                    {hour}
                  </option>
                ))}
              </select>
              <span>:</span>
              <select
                value={startTimeParts.minute}
                onChange={(event) =>
                  handleTimePartChange('startTime', 'minute', event.target.value)
                }
                aria-label="시작 분"
              >
                {MINUTE_OPTIONS.map((minute) => (
                  <option key={minute} value={minute}>
                    {minute}
                  </option>
                ))}
              </select>
            </div>
            <span className="schedule-time-separator">~</span>
            <div className="schedule-time-picker">
              <select
                value={endTimeParts.hour}
                onChange={(event) =>
                  handleTimePartChange('endTime', 'hour', event.target.value)
                }
                aria-label="종료 시"
              >
                {HOUR_OPTIONS.map((hour) => (
                  <option key={hour} value={hour}>
                    {hour}
                  </option>
                ))}
              </select>
              <span>:</span>
              <select
                value={endTimeParts.minute}
                onChange={(event) =>
                  handleTimePartChange('endTime', 'minute', event.target.value)
                }
                aria-label="종료 분"
              >
                {MINUTE_OPTIONS.map((minute) => (
                  <option key={minute} value={minute}>
                    {minute}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <textarea
            value={draft.note}
            onChange={(event) => handleDraftFieldChange('note', event.target.value)}
            placeholder="메모"
            aria-label="일정 메모"
            rows={3}
          />
          <div className="schedule-form-actions">
            <button type="submit">{isEditing ? '저장' : '추가'}</button>
            {isEditing ? (
              <button type="button" onClick={handleCancelEdit}>
                취소
              </button>
            ) : null}
          </div>
        </form>

        {selectedDateEvents.length === 0 ? (
          <p className="schedule-empty">아직 등록된 일정이 없습니다.</p>
        ) : (
          <ul className="schedule-list">
            {selectedDateEvents.map((calendarEvent) => {
              const timeLabel = formatTimeRange(
                calendarEvent.startTime,
                calendarEvent.endTime,
              )

              return (
                <li
                  key={calendarEvent.id}
                  className={[
                    'schedule-item',
                    calendarEvent.source !== 'user' ? 'is-holiday' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <div className="schedule-item-content">
                    <strong>{calendarEvent.title}</strong>
                    {timeLabel ? (
                      <span className="schedule-meta">{timeLabel}</span>
                    ) : null}
                    {calendarEvent.note ? (
                      <p className="schedule-note">{calendarEvent.note}</p>
                    ) : null}
                  </div>
                  {calendarEvent.source === 'user' ? (
                    <div className="schedule-item-actions">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(calendarEvent.id)}
                      >
                        수정
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteEvent(calendarEvent.id)}
                      >
                        삭제
                      </button>
                    </div>
                  ) : null}
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </main>
  )
}

export default App
