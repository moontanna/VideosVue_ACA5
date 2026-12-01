export interface EventReminder {
  eventId: string
  email: string
  createdAt: string
}

const remindersStorageKey = 'orbital-recordatorios'

function isEventReminder(value: unknown): value is EventReminder {
  if (typeof value !== 'object' || value === null) return false
  const reminder = value as Record<string, unknown>
  return (
    typeof reminder.eventId === 'string' &&
    typeof reminder.email === 'string' &&
    typeof reminder.createdAt === 'string'
  )
}

function loadAllReminders(): EventReminder[] {
  const savedReminders = localStorage.getItem(remindersStorageKey)
  if (!savedReminders) return []

  try {
    const parsed: unknown = JSON.parse(savedReminders)
    if (!Array.isArray(parsed) || !parsed.every(isEventReminder)) {
      throw new Error('La lista de recordatorios tiene un formato inválido.')
    }
    return parsed
  } catch (error) {
    console.error('No se pudieron leer los recordatorios.', error)
    throw new Error('No se pudieron leer los recordatorios.')
  }
}

export function getEventReminders(email: string): EventReminder[] {
  const normalizedEmail = email.trim().toLowerCase()
  return loadAllReminders()
    .filter((reminder) => reminder.email === normalizedEmail)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

export function saveEventReminder(email: string, eventId: string): EventReminder[] {
  const normalizedEmail = email.trim().toLowerCase()
  if (!normalizedEmail || !eventId) {
    throw new Error('Se requiere una cuenta y un evento para guardar el recordatorio.')
  }

  const allReminders = loadAllReminders()
  if (allReminders.some((reminder) =>
    reminder.email === normalizedEmail && reminder.eventId === eventId
  )) {
    return allReminders.filter((reminder) => reminder.email === normalizedEmail)
  }

  const reminder: EventReminder = {
    eventId,
    email: normalizedEmail,
    createdAt: new Date().toISOString(),
  }
  const updatedReminders = [...allReminders, reminder]
  localStorage.setItem(remindersStorageKey, JSON.stringify(updatedReminders))
  return updatedReminders.filter((entry) => entry.email === normalizedEmail)
}

export function removeEventReminder(email: string, eventId: string): EventReminder[] {
  const normalizedEmail = email.trim().toLowerCase()
  const updatedReminders = loadAllReminders().filter(
    (reminder) => reminder.email !== normalizedEmail || reminder.eventId !== eventId,
  )
  localStorage.setItem(remindersStorageKey, JSON.stringify(updatedReminders))
  return updatedReminders.filter((reminder) => reminder.email === normalizedEmail)
}

export function removeRemindersForEvent(eventId: string) {
  const updatedReminders = loadAllReminders().filter((reminder) => reminder.eventId !== eventId)
  localStorage.setItem(remindersStorageKey, JSON.stringify(updatedReminders))
}
