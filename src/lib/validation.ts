type ScheduleValidationInput = {
  title: string
  startTime: string
  endTime: string
}

export function validateScheduleDraft({
  title,
  startTime,
  endTime,
}: ScheduleValidationInput) {
  if (!title.trim()) {
    return '제목을 입력해 주세요.'
  }

  if (startTime && endTime && startTime > endTime) {
    return '시작 시간은 종료 시간보다 늦을 수 없습니다.'
  }

  return ''
}
