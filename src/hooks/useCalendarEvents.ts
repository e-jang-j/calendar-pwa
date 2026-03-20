import { useCallback, useEffect, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { getDateKey } from '../lib/calendar'
import { supabase } from '../lib/supabase'
import type { EventFormState, EventRow, MonthEventCountMap } from '../types/calendar'

type UseCalendarEventsParams = {
  user: User | null
  selectedDateKey: string
  currentMonth: Date
}

type EventActionResult = {
  error?: string
}

export function useCalendarEvents({
  user,
  selectedDateKey,
  currentMonth,
}: UseCalendarEventsParams) {
  const [events, setEvents] = useState<EventRow[]>([])
  const [monthEventCounts, setMonthEventCounts] = useState<MonthEventCountMap>({})
  const [isLoadingEvents, setIsLoadingEvents] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const loadEventsForSelectedDate = useCallback(async () => {
    if (!user) {
      setEvents([])
      return { error: undefined }
    }

    setIsLoadingEvents(true)

    const { data, error } = await supabase
      .from('events')
      .select(
        'id, user_id, date_key, title, start_time, end_time, note, created_at, updated_at',
      )
      .eq('user_id', user.id)
      .eq('date_key', selectedDateKey)
      .order('created_at', { ascending: false })

    if (error) {
      setEvents([])
      setIsLoadingEvents(false)
      return { error: `일정 불러오기 실패: ${error.message}` }
    }

    setEvents((data ?? []) as EventRow[])
    setIsLoadingEvents(false)
    return { error: undefined }
  }, [selectedDateKey, user])

  const loadMonthEventCounts = useCallback(async () => {
    if (!user) {
      setMonthEventCounts({})
      return { error: undefined }
    }

    const firstDay = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1)
    const lastDay = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0)

    const { data, error } = await supabase
      .from('events')
      .select('date_key')
      .eq('user_id', user.id)
      .gte('date_key', getDateKey(firstDay))
      .lte('date_key', getDateKey(lastDay))

    if (error) {
      setMonthEventCounts({})
      return { error: `월 일정 표시 불러오기 실패: ${error.message}` }
    }

    const nextMap: MonthEventCountMap = {}

    for (const item of data ?? []) {
      const dateKey = item.date_key as string
      nextMap[dateKey] = (nextMap[dateKey] ?? 0) + 1
    }

    setMonthEventCounts(nextMap)
    return { error: undefined }
  }, [currentMonth, user])

  const refreshAllForCurrentView = useCallback(async () => {
    const eventsResult = await loadEventsForSelectedDate()
    const monthResult = await loadMonthEventCounts()
    return { error: eventsResult.error ?? monthResult.error }
  }, [loadEventsForSelectedDate, loadMonthEventCounts])

  const saveEvent = useCallback(
    async (form: EventFormState): Promise<EventActionResult> => {
      if (!user) {
        return { error: '먼저 로그인해 주세요.' }
      }

      setIsSaving(true)

      const { error } = await supabase.from('events').insert({
        user_id: user.id,
        date_key: selectedDateKey,
        title: form.title.trim(),
        start_time: form.startTime,
        end_time: form.endTime,
        note: form.note.trim(),
      })

      if (error) {
        setIsSaving(false)
        return { error: `저장 실패: ${error.message}` }
      }

      await refreshAllForCurrentView()
      setIsSaving(false)
      return { error: undefined }
    },
    [refreshAllForCurrentView, selectedDateKey, user],
  )

  const updateEvent = useCallback(
    async (eventId: string, form: EventFormState): Promise<EventActionResult> => {
      if (!user) {
        return { error: '먼저 로그인해 주세요.' }
      }

      setIsSaving(true)

      const { error } = await supabase
        .from('events')
        .update({
          title: form.title.trim(),
          start_time: form.startTime,
          end_time: form.endTime,
          note: form.note.trim(),
        })
        .eq('id', eventId)
        .eq('user_id', user.id)

      if (error) {
        setIsSaving(false)
        return { error: `수정 실패: ${error.message}` }
      }

      await refreshAllForCurrentView()
      setIsSaving(false)
      return { error: undefined }
    },
    [refreshAllForCurrentView, user],
  )

  const deleteEvent = useCallback(
    async (eventId: string): Promise<EventActionResult> => {
      if (!user) {
        return { error: '먼저 로그인해 주세요.' }
      }

      setIsDeleting(true)

      const { error } = await supabase
        .from('events')
        .delete()
        .eq('id', eventId)
        .eq('user_id', user.id)

      if (error) {
        setIsDeleting(false)
        return { error: `삭제 실패: ${error.message}` }
      }

      await refreshAllForCurrentView()
      setIsDeleting(false)
      return { error: undefined }
    },
    [refreshAllForCurrentView, user],
  )

  useEffect(() => {
    void loadEventsForSelectedDate()
  }, [loadEventsForSelectedDate])

  useEffect(() => {
    void loadMonthEventCounts()
  }, [loadMonthEventCounts])

  return {
    events,
    monthEventCounts,
    isLoadingEvents,
    isSaving,
    isDeleting,
    loadEventsForSelectedDate,
    loadMonthEventCounts,
    saveEvent,
    updateEvent,
    deleteEvent,
    refreshAllForCurrentView,
  }
}
