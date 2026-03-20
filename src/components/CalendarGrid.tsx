import { WEEK_DAYS, getDateKey, isSameDate } from '../lib/calendar'
import type { CalendarDay, MonthEventCountMap } from '../types/calendar'

type CalendarGridProps = {
  calendarDays: CalendarDay[]
  selectedDate: Date
  today: Date
  monthEventCounts: MonthEventCountMap
  onSelectDate: (date: Date) => void
}

export function CalendarGrid({
  calendarDays,
  selectedDate,
  today,
  monthEventCounts,
  onSelectDate,
}: CalendarGridProps) {
  return (
    <>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
          gap: '6px',
          marginBottom: '6px',
        }}
      >
        {WEEK_DAYS.map((day) => (
          <div
            key={day}
            style={{
              textAlign: 'center',
              fontSize: '0.8rem',
              fontWeight: 600,
              color: 'var(--app-muted)',
              padding: '4px 0',
            }}
          >
            {day}
          </div>
        ))}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
          gap: '6px',
          marginBottom: '16px',
        }}
      >
        {calendarDays.map(({ date, isCurrentMonth }) => {
          const isSelected = isSameDate(date, selectedDate)
          const isToday = isSameDate(date, today)
          const dateKey = getDateKey(date)
          const eventCount = monthEventCounts[dateKey] ?? 0

          return (
            <button
              key={dateKey}
              type="button"
              onClick={() => onSelectDate(date)}
              style={{
                minHeight: '64px',
                padding: '8px 4px',
                borderRadius: '10px',
                border: isSelected
                  ? '1px solid var(--app-primary)'
                  : isToday
                    ? '1px solid var(--app-primary)'
                    : '1px solid var(--app-border)',
                background: isSelected ? 'var(--app-primary-soft)' : 'var(--app-surface)',
                color: isCurrentMonth ? 'var(--app-text)' : 'var(--app-muted)',
                fontWeight: isToday ? 700 : 500,
                cursor: 'pointer',
                display: 'grid',
                alignContent: 'space-between',
                justifyItems: 'center',
              }}
            >
              <span>{date.getDate()}</span>
              <span
                style={{
                  minHeight: '16px',
                  minWidth: '16px',
                  padding: eventCount > 0 ? '0 5px' : 0,
                  borderRadius: '999px',
                  background: eventCount > 0 ? 'var(--app-primary)' : 'transparent',
                  color: eventCount > 0 ? '#ffffff' : 'transparent',
                  fontSize: '0.72rem',
                  lineHeight: '16px',
                  fontWeight: 600,
                }}
              >
                {eventCount > 0 ? eventCount : '.'}
              </span>
            </button>
          )
        })}
      </div>
    </>
  )
}
