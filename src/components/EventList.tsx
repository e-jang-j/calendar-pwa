import type { EventRow } from '../types/calendar'

type EventListProps = {
  events: EventRow[]
  isLoading: boolean
  onEdit: (event: EventRow) => void
  onDelete: (eventId: string) => void
}

export function EventList({ events, isLoading, onEdit, onDelete }: EventListProps) {
  return (
    <section style={{ display: 'grid', gap: '10px' }}>
      <h2 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--app-text)' }}>
        선택한 날짜의 일정
      </h2>

      {isLoading ? (
        <p style={{ margin: 0, color: 'var(--app-muted)' }}>일정을 불러오는 중...</p>
      ) : events.length === 0 ? (
        <p style={{ margin: 0, color: 'var(--app-muted)' }}>등록된 일정이 없습니다.</p>
      ) : (
        <ul
          style={{
            listStyle: 'none',
            padding: 0,
            margin: 0,
            display: 'grid',
            gap: '10px',
          }}
        >
          {events.map((event) => (
            <li
              key={event.id}
              style={{
                padding: '12px 14px',
                border: '1px solid var(--app-border)',
                borderRadius: '12px',
                background: 'var(--app-surface)',
              }}
            >
              <strong style={{ display: 'block', marginBottom: '6px', color: 'var(--app-text)' }}>
                {event.title}
              </strong>
              <div style={{ fontSize: '0.95rem', color: 'var(--app-muted)', lineHeight: 1.5 }}>
                <div>
                  시간: {event.start_time}~{event.end_time}
                </div>
                <div>메모: {event.note || '-'}</div>
              </div>
              <div
                style={{
                  display: 'flex',
                  gap: '8px',
                  flexWrap: 'wrap',
                  marginTop: '10px',
                }}
              >
                <button
                  type="button"
                  onClick={() => onEdit(event)}
                  style={{
                    minHeight: '40px',
                    padding: '8px 12px',
                    borderRadius: '10px',
                    border: '1px solid var(--app-border)',
                    background: 'var(--app-button-bg)',
                    color: 'var(--app-text)',
                    cursor: 'pointer',
                  }}
                >
                  수정
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(event.id)}
                  style={{
                    minHeight: '40px',
                    padding: '8px 12px',
                    borderRadius: '10px',
                    border: '1px solid var(--app-border)',
                    background: 'var(--app-button-bg)',
                    color: 'var(--app-text)',
                    cursor: 'pointer',
                  }}
                >
                  삭제
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
