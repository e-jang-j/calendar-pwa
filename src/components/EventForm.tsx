import { getSelectedDateLabel } from '../lib/calendar'
import type { EventFormState } from '../types/calendar'

type EventFormProps = {
  selectedDate: Date
  form: EventFormState
  isSaving: boolean
  isEditMode: boolean
  onTitleChange: (value: string) => void
  onStartTimeChange: (value: string) => void
  onEndTimeChange: (value: string) => void
  onNoteChange: (value: string) => void
  onSubmit: () => void
  onCancelEdit: () => void
}

export function EventForm({
  selectedDate,
  form,
  isSaving,
  isEditMode,
  onTitleChange,
  onStartTimeChange,
  onEndTimeChange,
  onNoteChange,
  onSubmit,
  onCancelEdit,
}: EventFormProps) {
  return (
    <section
      style={{
        display: 'grid',
        gap: '10px',
        marginBottom: '16px',
        padding: isEditMode ? '12px' : 0,
        border: isEditMode ? '1px solid var(--app-border)' : 'none',
        borderRadius: isEditMode ? '12px' : 0,
        background: isEditMode ? 'var(--app-primary-soft)' : 'transparent',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          flexWrap: 'wrap',
        }}
      >
        <h2 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--app-text)' }}>
          선택한 날짜: {getSelectedDateLabel(selectedDate)}
        </h2>
        {isEditMode ? (
          <span
            style={{
              padding: '4px 8px',
              borderRadius: '999px',
              background: 'var(--app-surface)',
              color: 'var(--app-primary-text)',
              fontSize: '0.85rem',
              fontWeight: 600,
            }}
          >
            수정 중
          </span>
        ) : null}
      </div>

      <input
        type="text"
        value={form.title}
        onChange={(event) => onTitleChange(event.target.value)}
        placeholder="일정 제목"
        style={{
          minHeight: '44px',
          padding: '10px 12px',
          borderRadius: '10px',
          border: '1px solid var(--app-border)',
          background: 'var(--app-input-bg)',
          color: 'var(--app-text)',
        }}
      />

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '10px',
        }}
      >
        <input
          type="time"
          value={form.startTime}
          onChange={(event) => onStartTimeChange(event.target.value)}
          style={{
            minHeight: '44px',
            padding: '10px 12px',
            borderRadius: '10px',
            border: '1px solid var(--app-border)',
            background: 'var(--app-input-bg)',
            color: 'var(--app-text)',
          }}
        />
        <input
          type="time"
          value={form.endTime}
          onChange={(event) => onEndTimeChange(event.target.value)}
          style={{
            minHeight: '44px',
            padding: '10px 12px',
            borderRadius: '10px',
            border: '1px solid var(--app-border)',
            background: 'var(--app-input-bg)',
            color: 'var(--app-text)',
          }}
        />
      </div>

      <textarea
        value={form.note}
        onChange={(event) => onNoteChange(event.target.value)}
        placeholder="메모"
        rows={3}
        style={{
          padding: '10px 12px',
          borderRadius: '10px',
          border: '1px solid var(--app-border)',
          background: 'var(--app-input-bg)',
          color: 'var(--app-text)',
          resize: 'vertical',
          boxSizing: 'border-box',
        }}
      />

      <div
        style={{
          display: 'flex',
          gap: '10px',
          flexWrap: 'wrap',
        }}
      >
        <button
          type="button"
          onClick={onSubmit}
          disabled={isSaving}
          style={{
            minHeight: '44px',
            padding: '10px 14px',
            borderRadius: '10px',
            border: '1px solid var(--app-border)',
            background: 'var(--app-button-bg)',
            color: 'var(--app-text)',
            cursor: isSaving ? 'default' : 'pointer',
          }}
        >
          {isSaving ? '저장 중...' : isEditMode ? '수정 완료' : '저장'}
        </button>

        {isEditMode ? (
          <button
            type="button"
            onClick={onCancelEdit}
            style={{
              minHeight: '44px',
              padding: '10px 14px',
              borderRadius: '10px',
              border: '1px solid var(--app-border)',
              background: 'var(--app-button-bg)',
              color: 'var(--app-text)',
              cursor: 'pointer',
            }}
          >
            취소
          </button>
        ) : null}
      </div>
    </section>
  )
}
