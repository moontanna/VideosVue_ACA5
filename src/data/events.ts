import { videos } from './games'
import { juegosTienda } from './tienda'

export type EventImportance = 'Alta' | 'Media' | 'Baja'

export interface EventRecord {
  id: string
  title: string
  startsAt: string
  endsAt: string
  description: string
  importance: EventImportance
  topic: string
  location: string
  attendeeEmails: string[]
}

const gameReleaseSlots = [
  { day: '2026-11-02', time: '00:00', description: 'Lanzamiento global digital y apertura de servidores.' },
  { day: '2026-11-05', time: '18:00', description: 'Acceso anticipado disponible para miembros de Orbital.' },
  { day: '2026-11-09', time: '12:00', description: 'Estreno oficial en tienda con parche de día uno.' },
  { day: '2026-11-12', time: '16:30', description: 'Liberación de descarga y evento comunitario de lanzamiento.' },
  { day: '2026-11-16', time: '19:00', description: 'Estreno mundial simultáneo en PC y consolas.' },
  { day: '2026-11-19', time: '15:00', description: 'Disponible para compra directa y descarga inmediata.' },
  { day: '2026-11-23', time: '20:00', description: 'Lanzamiento nocturno con recompensas exclusivas de reserva.' },
  { day: '2026-11-27', time: '11:00', description: 'Estreno oficial de cierre de mes en la plataforma.' },
  { day: '2026-11-30', time: '17:00', description: 'Desbloqueo global y transmisión especial de bienvenida.' },
]

const videoReleaseSlots = [
  { day: '2026-11-04', time: '14:00' },
  { day: '2026-11-08', time: '16:00' },
  { day: '2026-11-14', time: '19:30' },
  { day: '2026-11-18', time: '13:00' },
  { day: '2026-11-24', time: '21:00' },
  { day: '2026-11-29', time: '18:00' },
]

function endTime(day: string, time: string): string {
  const end = new Date(`${day}T${time}:00`)
  end.setHours(end.getHours() + 1)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${end.getFullYear()}-${pad(end.getMonth() + 1)}-${pad(end.getDate())}T${pad(end.getHours())}:${pad(end.getMinutes())}`
}

const gameEvents: EventRecord[] = gameReleaseSlots.flatMap((slot, index) => {
  const game = juegosTienda[index]
  if (!game) return []

  return [{
    id: `fixture-game-${index + 1}`,
    title: `Estreno: ${game.titulo}`,
    startsAt: `${slot.day}T${slot.time}`,
    endsAt: endTime(slot.day, slot.time),
    description: slot.description,
    importance: index < 3 ? 'Alta' : index < 6 ? 'Media' : 'Baja',
    topic: 'Juegos',
    location: 'Orbital Store / PC',
    attendeeEmails: [],
  }]
})

const videoEvents: EventRecord[] = videos.slice(-6).flatMap((video, index) => {
  const slot = videoReleaseSlots[index]
  if (!slot) return []

  return [{
    id: `fixture-video-${video.id}`,
    title: `Video: ${video.titulo}`,
    startsAt: `${slot.day}T${slot.time}`,
    endsAt: endTime(slot.day, slot.time),
    description: 'Estreno de video gameplay/tráiler en el canal de la comunidad.',
    importance: 'Media',
    topic: 'Videos',
    location: 'Orbital Stream',
    attendeeEmails: [],
  }]
})

export const initialEvents: EventRecord[] = [...gameEvents, ...videoEvents]

const eventsStorageKey = 'orbital-eventos'
const eventsSeedVersionKey = 'orbital-eventos-seed-version'
const currentEventsSeedVersion = '2'
const replacedSampleIds = new Set([
  'orbital-game-launch',
  'orbital-community-live',
  'orbital-video-premiere',
])

function isEventRecord(value: unknown): value is EventRecord {
  if (typeof value !== 'object' || value === null) return false

  const event = value as Record<string, unknown>
  return (
    typeof event.id === 'string' &&
    typeof event.title === 'string' &&
    typeof event.startsAt === 'string' &&
    typeof event.endsAt === 'string' &&
    typeof event.description === 'string' &&
    (event.importance === 'Alta' || event.importance === 'Media' || event.importance === 'Baja') &&
    typeof event.topic === 'string' &&
    typeof event.location === 'string' &&
    Array.isArray(event.attendeeEmails) &&
    event.attendeeEmails.every((email) => typeof email === 'string')
  )
}

export function loadEvents(): EventRecord[] {
  const savedEvents = localStorage.getItem(eventsStorageKey)
  if (!savedEvents) {
    saveEvents(initialEvents)
    localStorage.setItem(eventsSeedVersionKey, currentEventsSeedVersion)
    return [...initialEvents]
  }

  try {
    const parsed: unknown = JSON.parse(savedEvents)
    if (!Array.isArray(parsed) || !parsed.every(isEventRecord)) {
      throw new Error('La lista de eventos tiene un formato inválido.')
    }

    if (localStorage.getItem(eventsSeedVersionKey) === currentEventsSeedVersion) {
      return parsed
    }

    const savedCustomEvents = parsed.filter((event) => !replacedSampleIds.has(event.id))
    const migratedEvents = [...initialEvents, ...savedCustomEvents]
    saveEvents(migratedEvents)
    localStorage.setItem(eventsSeedVersionKey, currentEventsSeedVersion)
    return migratedEvents
  } catch (error) {
    console.error('No se pudieron leer los eventos.', error)
    throw new Error('No se pudieron leer los eventos.')
  }
}

export function saveEvents(events: EventRecord[]) {
  localStorage.setItem(eventsStorageKey, JSON.stringify(events))
}
