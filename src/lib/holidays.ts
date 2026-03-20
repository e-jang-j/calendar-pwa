import { getDateKey, parseDateKey } from './calendar'
import type { CountryCode, HolidayEvent } from '../types/calendar'

const japaneseHolidayCache = new Map<number, Map<string, HolidayEvent[]>>()
const koreanHolidayCache = new Map<number, Map<string, HolidayEvent[]>>()
const koreanLunarFormatter = new Intl.DateTimeFormat('ko-KR-u-ca-chinese', {
  month: 'numeric',
  day: 'numeric',
})

function getNthMonday(year: number, monthIndex: number, nth: number) {
  const firstDay = new Date(year, monthIndex, 1)
  const firstMondayOffset = (8 - firstDay.getDay()) % 7
  return 1 + firstMondayOffset + (nth - 1) * 7
}

function getVernalEquinoxDay(year: number) {
  return (
    Math.floor(20.8431 + 0.242194 * (year - 1980)) -
    Math.floor((year - 1980) / 4)
  )
}

function getAutumnEquinoxDay(year: number) {
  return (
    Math.floor(23.2488 + 0.242194 * (year - 1980)) -
    Math.floor((year - 1980) / 4)
  )
}

function appendHoliday(
  map: Map<string, HolidayEvent[]>,
  date: Date,
  title: string,
  country: CountryCode,
) {
  const key = getDateKey(date)
  const current = map.get(key) ?? []

  if (current.some((holiday) => holiday.title === title && holiday.country === country)) {
    return
  }

  current.push({
    id: `${country}-${key}-${title}`,
    title,
    country,
  })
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

export function getHolidayEvents(date: Date) {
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
