import { useEffect, useMemo, useState } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { AuthSection } from './components/AuthSection'
import { CalendarGrid } from './components/CalendarGrid'
import { CalendarHeader } from './components/CalendarHeader'
import { EventForm } from './components/EventForm'
import { EventList } from './components/EventList'
import { useCalendarEvents } from './hooks/useCalendarEvents'
import {
  createEmptyForm,
  getCalendarDays,
  getDateKey,
  getMonthLabel,
  getToday,
} from './lib/calendar'
import { supabase } from './lib/supabase'
import type { EventFormState, EventRow } from './types/calendar'

type MessageTone = 'success' | 'error' | 'info'
type ThemeMode = 'light' | 'dark' | 'system'
type ResolvedTheme = 'light' | 'dark'

const THEME_STORAGE_KEY = 'calendar-pwa-theme'

function getSystemTheme(): ResolvedTheme {
  if (
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark'
  }

  return 'light'
}

function getStoredThemeMode(): ThemeMode {
  if (typeof window === 'undefined') return 'system'

  const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY)
  if (storedTheme === 'light' || storedTheme === 'dark' || storedTheme === 'system') {
    return storedTheme
  }

  return 'system'
}

function App() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [user, setUser] = useState<User | null>(null)
  const [message, setMessage] = useState('')
  const [messageTone, setMessageTone] = useState<MessageTone>('info')
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => getStoredThemeMode())
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(() => getSystemTheme())
  const [selectedDate, setSelectedDate] = useState(() => getToday())
  const [currentMonth, setCurrentMonth] = useState(
    () => new Date(getToday().getFullYear(), getToday().getMonth(), 1),
  )
  const [form, setForm] = useState<EventFormState>(() => createEmptyForm())
  const [editingEventId, setEditingEventId] = useState<string | null>(null)
  const [isSigningUp, setIsSigningUp] = useState(false)
  const [isSigningIn, setIsSigningIn] = useState(false)
  const [isSigningOut, setIsSigningOut] = useState(false)

  const calendarDays = useMemo(() => getCalendarDays(currentMonth), [currentMonth])
  const selectedDateKey = getDateKey(selectedDate)
  const today = getToday()
  const isEditMode = editingEventId !== null
  const resolvedTheme = themeMode === 'system' ? systemTheme : themeMode

  const {
    events,
    monthEventCounts,
    isLoadingEvents,
    isSaving,
    deleteEvent,
    saveEvent,
    updateEvent,
  } = useCalendarEvents({
    user,
    selectedDateKey,
    currentMonth,
  })

  useEffect(() => {
    let mounted = true

    const syncSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (!mounted) return
      setUser(session?.user ?? null)
    }

    void syncSession()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session: Session | null) => {
      if (!mounted) return
      setUser(session?.user ?? null)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = (event: MediaQueryListEvent) => {
      setSystemTheme(event.matches ? 'dark' : 'light')
    }

    setSystemTheme(mediaQuery.matches ? 'dark' : 'light')

    if ('addEventListener' in mediaQuery) {
      mediaQuery.addEventListener('change', handleChange)
      return () => mediaQuery.removeEventListener('change', handleChange)
    }

    const legacyMediaQuery = mediaQuery as MediaQueryList & {
      addListener: (listener: (event: MediaQueryListEvent) => void) => void
      removeListener: (listener: (event: MediaQueryListEvent) => void) => void
    }

    legacyMediaQuery.addListener(handleChange)
    return () => legacyMediaQuery.removeListener(handleChange)
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return

    window.localStorage.setItem(THEME_STORAGE_KEY, themeMode)
  }, [themeMode])

  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme
    document.documentElement.style.colorScheme = resolvedTheme

    const themeColorMeta = document.querySelector('meta[name="theme-color"]')
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', resolvedTheme === 'dark' ? '#11131a' : '#f8f8fa')
    }
  }, [resolvedTheme])

  const handleSignUp = async () => {
    setIsSigningUp(true)
    setMessage('')

    const {
      data: { user: signedUpUser },
      error,
    } = await supabase.auth.signUp({
      email,
      password,
    })

    if (error) {
      setMessage(`회원가입 실패: ${error.message}`)
      setMessageTone('error')
      setIsSigningUp(false)
      return
    }

    if (signedUpUser) {
      setUser(signedUpUser)
    }

    setMessage('회원가입 요청이 완료되었습니다. 이메일 인증이 켜져 있다면 메일을 확인해 주세요.')
    setMessageTone('success')
    setIsSigningUp(false)
  }

  const handleSignIn = async () => {
    setIsSigningIn(true)
    setMessage('')

    const {
      data: { user: signedInUser },
      error,
    } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      setMessage(`로그인 실패: ${error.message}`)
      setMessageTone('error')
      setIsSigningIn(false)
      return
    }

    setUser(signedInUser ?? null)
    setMessage('로그인되었습니다.')
    setMessageTone('success')
    setIsSigningIn(false)
  }

  const handleSignOut = async () => {
    setIsSigningOut(true)
    setMessage('')

    const { error } = await supabase.auth.signOut()

    if (error) {
      setMessage(`로그아웃 실패: ${error.message}`)
      setMessageTone('error')
      setIsSigningOut(false)
      return
    }

    setUser(null)
    setForm(createEmptyForm())
    setEditingEventId(null)
    setMessage('로그아웃되었습니다.')
    setMessageTone('success')
    setIsSigningOut(false)
  }

  const handlePreviousMonth = () => {
    setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1))
  }

  const handleNextMonth = () => {
    setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1))
  }

  const handleToday = () => {
    const nextToday = getToday()
    setSelectedDate(nextToday)
    setCurrentMonth(new Date(nextToday.getFullYear(), nextToday.getMonth(), 1))
    setEditingEventId(null)
    setForm(createEmptyForm())
    setMessage('')
  }

  const handleSelectDate = (date: Date) => {
    setSelectedDate(date)
    setCurrentMonth(new Date(date.getFullYear(), date.getMonth(), 1))
    setEditingEventId(null)
    setForm(createEmptyForm())
    setMessage('')
  }

  const handleEditEvent = (event: EventRow) => {
    setEditingEventId(event.id)
    setForm({
      title: event.title,
      startTime: event.start_time,
      endTime: event.end_time,
      note: event.note,
    })
    setMessage('')
  }

  const handleCancelEdit = () => {
    setEditingEventId(null)
    setForm(createEmptyForm())
    setMessage('')
  }

  const handleDeleteEvent = async (eventId: string) => {
    const result = await deleteEvent(eventId)

    if (result.error) {
      setMessage(result.error)
      setMessageTone('error')
      return
    }

    if (editingEventId === eventId) {
      setEditingEventId(null)
      setForm(createEmptyForm())
    }

    setMessage('일정이 삭제되었습니다.')
    setMessageTone('success')
  }

  const handleSaveEvent = async () => {
    if (!user) {
      setMessage('먼저 로그인해 주세요.')
      setMessageTone('error')
      return
    }

    if (!form.title.trim()) {
      setMessage('제목을 입력해 주세요.')
      setMessageTone('error')
      return
    }

    if (form.startTime > form.endTime) {
      setMessage('시작 시간은 종료 시간보다 늦을 수 없습니다.')
      setMessageTone('error')
      return
    }

    setMessage('')

    if (isEditMode && editingEventId) {
      const result = await updateEvent(editingEventId, form)

      if (result.error) {
        setMessage(result.error)
        setMessageTone('error')
        return
      }

      setForm(createEmptyForm())
      setEditingEventId(null)
      setMessage('일정이 수정되었습니다.')
      setMessageTone('success')
      return
    }

    const result = await saveEvent(form)

    if (result.error) {
      setMessage(result.error)
      setMessageTone('error')
      return
    }

    setForm(createEmptyForm())
    setMessage('일정이 저장되었습니다.')
    setMessageTone('success')
  }

  return (
    <main
      style={{
        minHeight: '100svh',
        padding: '16px',
        boxSizing: 'border-box',
        background: 'var(--app-bg)',
        color: 'var(--app-text)',
      }}
    >
      <section
        style={{
          width: 'min(100%, 760px)',
          margin: '0 auto',
          padding: '16px',
          border: '1px solid var(--app-border)',
          borderRadius: '16px',
          background: 'var(--app-surface)',
          boxSizing: 'border-box',
          boxShadow: 'var(--app-shadow)',
        }}
      >
        <div
          style={{
            display: 'flex',
            gap: '8px',
            flexWrap: 'wrap',
            marginBottom: '12px',
          }}
        >
          {(['light', 'dark', 'system'] as ThemeMode[]).map((mode) => {
            const isActive = themeMode === mode
            const label =
              mode === 'light' ? '라이트' : mode === 'dark' ? '다크' : '시스템'

            return (
              <button
                key={mode}
                type="button"
                onClick={() => setThemeMode(mode)}
                style={{
                  minHeight: '36px',
                  padding: '6px 12px',
                  borderRadius: '999px',
                  border: `1px solid ${isActive ? 'var(--app-primary)' : 'var(--app-border)'}`,
                  background: isActive ? 'var(--app-primary-soft)' : 'var(--app-button-bg)',
                  color: isActive ? 'var(--app-primary-text)' : 'var(--app-text)',
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                }}
              >
                {label}
              </button>
            )
          })}
        </div>

        <AuthSection
          email={email}
          password={password}
          userEmail={user?.email ?? null}
          isLoggedIn={user !== null}
          isSigningUp={isSigningUp}
          isSigningIn={isSigningIn}
          isSigningOut={isSigningOut}
          onEmailChange={setEmail}
          onPasswordChange={setPassword}
          onSignUp={handleSignUp}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
        />

        {message ? (
          <p
            style={{
              margin: '0 0 16px',
              lineHeight: 1.5,
              padding: '10px 12px',
              borderRadius: '10px',
              border: `1px solid ${
                messageTone === 'error'
                  ? 'var(--app-error-border)'
                  : messageTone === 'success'
                    ? 'var(--app-success-border)'
                    : 'var(--app-border)'
              }`,
              background:
                messageTone === 'error'
                  ? 'var(--app-error-bg)'
                  : messageTone === 'success'
                    ? 'var(--app-success-bg)'
                    : 'var(--app-surface-soft)',
              color:
                messageTone === 'error'
                  ? 'var(--app-error-text)'
                  : messageTone === 'success'
                    ? 'var(--app-success-text)'
                    : 'var(--app-muted-strong)',
            }}
          >
            {message}
          </p>
        ) : null}

        {user ? (
          <>
            <CalendarHeader
              monthLabel={getMonthLabel(currentMonth)}
              onPreviousMonth={handlePreviousMonth}
              onToday={handleToday}
              onNextMonth={handleNextMonth}
            />

            <CalendarGrid
              calendarDays={calendarDays}
              selectedDate={selectedDate}
              today={today}
              monthEventCounts={monthEventCounts}
              onSelectDate={handleSelectDate}
            />

            <EventForm
              selectedDate={selectedDate}
              form={form}
              isSaving={isSaving}
              isEditMode={isEditMode}
              onTitleChange={(value) => setForm((current) => ({ ...current, title: value }))}
              onStartTimeChange={(value) =>
                setForm((current) => ({ ...current, startTime: value }))
              }
              onEndTimeChange={(value) =>
                setForm((current) => ({ ...current, endTime: value }))
              }
              onNoteChange={(value) => setForm((current) => ({ ...current, note: value }))}
              onSubmit={handleSaveEvent}
              onCancelEdit={handleCancelEdit}
            />

            <EventList
              events={events}
              isLoading={isLoadingEvents}
              onEdit={handleEditEvent}
              onDelete={(eventId) => void handleDeleteEvent(eventId)}
            />
          </>
        ) : null}
      </section>
    </main>
  )
}

export default App
