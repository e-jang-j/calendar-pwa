type CalendarHeaderProps = {
  monthLabel: string
  onPreviousMonth: () => void
  onToday: () => void
  onNextMonth: () => void
}

export function CalendarHeader({
  monthLabel,
  onPreviousMonth,
  onToday,
  onNextMonth,
}: CalendarHeaderProps) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '10px',
        marginBottom: '12px',
      }}
    >
      <button
        type="button"
        onClick={onPreviousMonth}
        style={{
          minHeight: '40px',
          minWidth: '40px',
          padding: '8px 12px',
          borderRadius: '10px',
          border: '1px solid var(--app-border)',
          background: 'var(--app-button-bg)',
          color: 'var(--app-text)',
        }}
      >
        {'<'}
      </button>
      <div
        style={{
          display: 'grid',
          justifyItems: 'center',
          gap: '8px',
          flex: 1,
        }}
      >
        <h1 style={{ margin: 0, fontSize: '1.25rem', textAlign: 'center', color: 'var(--app-text)' }}>
          {monthLabel}
        </h1>
        <button
          type="button"
          onClick={onToday}
          style={{
            minHeight: '34px',
            padding: '6px 12px',
            borderRadius: '10px',
            border: '1px solid var(--app-border)',
            background: 'var(--app-button-bg)',
            color: 'var(--app-text)',
            fontSize: '0.9rem',
          }}
        >
          오늘
        </button>
      </div>
      <button
        type="button"
        onClick={onNextMonth}
        style={{
          minHeight: '40px',
          minWidth: '40px',
          padding: '8px 12px',
          borderRadius: '10px',
          border: '1px solid var(--app-border)',
          background: 'var(--app-button-bg)',
          color: 'var(--app-text)',
        }}
      >
        {'>'}
      </button>
    </div>
  )
}
