<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { VCalendar } from 'vuetify/labs/VCalendar'
import { getCurrentAccount, type AccountProfile } from '../data/accounts'
import { initialEvents, loadEvents, saveEvents, type EventImportance, type EventRecord } from '../data/events'
import {
  getEventReminders,
  removeEventReminder,
  removeRemindersForEvent,
  saveEventReminder,
  type EventReminder,
} from '../data/reminders'

const props = defineProps<{
  canManageEvents: boolean
}>()

interface CalendarEvent {
  id: string
  title: string
  start: Date
  end: Date
  color: string
  topic: string
  importance: EventImportance
}

interface EventForm {
  title: string
  startsAt: string
  endsAt: string
  description: string
  importance: EventImportance
  topic: string
  location: string
}

const eventTopicOptions = ['Juegos', 'Videos', 'Comunidad'] as const
const selectedDate = ref<Date[]>([new Date()])
const dialogAbierto = ref(false)
const eventoSeleccionado = ref<EventRecord | null>(null)
const account = ref<AccountProfile | null>(getCurrentAccount())
const events = ref<EventRecord[]>([])
const reminders = ref<EventReminder[]>([])
const loadError = ref('')
const eventError = ref('')
const reminderError = ref('')
const attendanceMessage = ref('')
const importanceFilter = ref('')
const topicFilter = ref('')
const eventForm = ref<EventForm>(emptyEventForm())
const adminPanel = ref<'create' | 'edit' | null>(null)
const editingEventId = ref<string | null>(null)
const selectedEditEventId = ref('')

function emptyEventForm(): EventForm {
  return {
    title: '',
    startsAt: '',
    endsAt: '',
    description: '',
    importance: 'Media',
    topic: 'Juegos',
    location: '',
  }
}

function colorForTopic(topic: string): string {
  const normalizedTopic = topic.trim().toLocaleLowerCase()
  if (normalizedTopic.includes('juego')) return '#ff70ad'
  if (normalizedTopic.includes('video')) return '#71e2ff'
  if (normalizedTopic.includes('comunidad')) return '#c4a7ff'

  const palette = ['#ffc86b', '#86efac', '#fca5a5', '#c4b5fd']
  const hash = [...normalizedTopic].reduce((value, character) => value + character.charCodeAt(0), 0)
  return palette[hash % palette.length] ?? '#c4b5fd'
}

function supportedTopic(topic: string): string {
  return eventTopicOptions.find((option) => option.toLocaleLowerCase() === topic.trim().toLocaleLowerCase())
    ?? 'Comunidad'
}

function iconForTopic(topic: string): string {
  const normalizedTopic = topic.trim().toLocaleLowerCase()
  if (normalizedTopic.includes('juego')) return 'mdi-controller-classic-outline'
  if (normalizedTopic.includes('video')) return 'mdi-play-circle-outline'
  if (normalizedTopic.includes('comunidad')) return 'mdi-account-group-outline'
  return 'mdi-calendar-star'
}

const isAdministrator = computed(() => props.canManageEvents)

const orderedEvents = computed(() =>
  [...events.value].sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
)

const savedReminderEvents = computed(() =>
  reminders.value.flatMap((reminder) => {
    const event = events.value.find((candidate) => candidate.id === reminder.eventId)
    return event ? [{ reminder, event }] : []
  }).sort((a, b) => a.event.startsAt.localeCompare(b.event.startsAt)),
)

const topics = computed(() =>
  [...new Set(orderedEvents.value.map((event) => event.topic))].sort((a, b) => a.localeCompare(b)),
)

const filteredEvents = computed(() =>
  orderedEvents.value.filter((event) => {
    if (importanceFilter.value && event.importance !== importanceFilter.value) return false
    if (topicFilter.value && event.topic !== topicFilter.value) return false
    return true
  }),
)

const calendarEvents = computed<CalendarEvent[]>(() =>
  filteredEvents.value.map((event) => ({
    id: event.id,
    title: event.title,
    start: new Date(event.startsAt),
    end: new Date(event.endsAt),
    color: colorForTopic(event.topic),
    topic: event.topic,
    importance: event.importance,
  })),
)

const usuarioAsiste = computed(() => {
  const email = account.value?.email
  return Boolean(email && eventoSeleccionado.value?.attendeeEmails.includes(email))
})

function refreshAccount() {
  account.value = getCurrentAccount()
  loadReminders()
}

function loadReminders() {
  reminderError.value = ''
  if (!account.value) {
    reminders.value = []
    return
  }

  try {
    reminders.value = getEventReminders(account.value.email)
  } catch (error) {
    console.error('No se pudieron cargar tus recordatorios.', error)
    reminderError.value = 'No se pudieron cargar tus recordatorios.'
  }
}

function resetFilters() {
  importanceFilter.value = ''
  topicFilter.value = ''
}

function closeAdminPanel() {
  adminPanel.value = null
  selectedEditEventId.value = ''
  editingEventId.value = null
  eventForm.value = emptyEventForm()
  eventError.value = ''
}

function openAdminPanel(panel: 'create' | 'edit') {
  if (!isAdministrator.value) return
  if (adminPanel.value === panel) {
    closeAdminPanel()
    return
  }

  adminPanel.value = panel
  selectedEditEventId.value = ''
  editingEventId.value = null
  eventForm.value = emptyEventForm()
  eventError.value = ''
}

function selectEventForEditing() {
  const event = events.value.find((candidate) => candidate.id === selectedEditEventId.value)
  if (event) {
    startEditingEvent(event)
    return
  }

  editingEventId.value = null
  eventForm.value = emptyEventForm()
  eventError.value = ''
}

function addEvent() {
  eventError.value = ''
  if (!isAdministrator.value) {
    eventError.value = 'Tu cuenta no tiene permiso para administrar eventos.'
    return
  }

  const start = new Date(eventForm.value.startsAt)
  const end = new Date(eventForm.value.endsAt)
  if (
    !eventForm.value.title.trim() ||
    !eventForm.value.topic.trim() ||
    !eventForm.value.location.trim() ||
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    end <= start
  ) {
    eventError.value = 'Completa los datos y asegúrate de que el fin sea posterior al inicio.'
    return
  }

  const event: EventRecord = {
    id: editingEventId.value ?? globalThis.crypto?.randomUUID?.() ?? `evento-${Date.now()}`,
    title: eventForm.value.title.trim(),
    startsAt: eventForm.value.startsAt,
    endsAt: eventForm.value.endsAt,
    description: eventForm.value.description.trim(),
    importance: eventForm.value.importance,
    topic: eventForm.value.topic.trim(),
    location: eventForm.value.location.trim(),
    attendeeEmails:
      events.value.find((currentEvent) => currentEvent.id === editingEventId.value)?.attendeeEmails ?? [],
  }

  try {
    const updatedEvents = editingEventId.value
      ? events.value.map((currentEvent) => currentEvent.id === event.id ? event : currentEvent)
      : [...events.value, event]
    saveEvents(updatedEvents)
    events.value = updatedEvents
    closeAdminPanel()
  } catch (error) {
    console.error('No se pudo guardar el evento.', error)
    eventError.value = 'No se pudo guardar el evento. Inténtalo de nuevo.'
  }
}

function startEditingEvent(event: EventRecord) {
  if (!isAdministrator.value) return

  adminPanel.value = 'edit'
  selectedEditEventId.value = event.id
  editingEventId.value = event.id
  eventError.value = ''
  eventForm.value = {
    title: event.title,
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    description: event.description,
    importance: event.importance,
    topic: supportedTopic(event.topic),
    location: event.location,
  }
}

function cancelEditingEvent() {
  closeAdminPanel()
}

function removeEditingEvent() {
  if (editingEventId.value) removeEvent(editingEventId.value)
}

function removeEvent(eventId: string) {
  if (!isAdministrator.value) return

  try {
    const updatedEvents = events.value.filter((event) => event.id !== eventId)
    saveEvents(updatedEvents)
    removeRemindersForEvent(eventId)
    events.value = updatedEvents
    loadReminders()
    if (selectedEditEventId.value === eventId) closeAdminPanel()
    if (eventoSeleccionado.value?.id === eventId) {
      eventoSeleccionado.value = null
      dialogAbierto.value = false
    }
  } catch (error) {
    console.error('No se pudo eliminar el evento.', error)
    eventError.value = 'No se pudo eliminar el evento. Inténtalo de nuevo.'
  }
}

function openEvent(event: Pick<CalendarEvent, 'id'>) {
  eventoSeleccionado.value = events.value.find((record) => record.id === event.id) ?? null
  attendanceMessage.value = ''
  dialogAbierto.value = eventoSeleccionado.value !== null
}

function isCalendarEvent(event: unknown): event is Pick<CalendarEvent, 'id' | 'title' | 'color' | 'topic'> {
  if (typeof event !== 'object' || event === null) return false

  return (
    'id' in event &&
    typeof event.id === 'string' &&
    'title' in event &&
    typeof event.title === 'string' &&
    'color' in event &&
    typeof event.color === 'string' &&
    'topic' in event &&
    typeof event.topic === 'string'
  )
}

function toggleAttendance() {
  const selectedEvent = eventoSeleccionado.value
  const email = account.value?.email
  if (!selectedEvent) return
  if (!email) {
    attendanceMessage.value = 'Inicia sesión con tu correo para registrar tu asistencia.'
    return
  }

  const attendees = new Set(selectedEvent.attendeeEmails)
  if (attendees.has(email)) {
    attendees.delete(email)
  } else {
    attendees.add(email)
  }

  const updatedEvent = { ...selectedEvent, attendeeEmails: [...attendees] }
  const updatedEvents = events.value.map((event) =>
    event.id === updatedEvent.id ? updatedEvent : event,
  )

  try {
    saveEvents(updatedEvents)
    events.value = updatedEvents
    eventoSeleccionado.value = updatedEvent
    attendanceMessage.value = attendees.has(email)
      ? 'Tu asistencia quedó registrada.'
      : 'Se canceló tu asistencia.'
  } catch (error) {
    console.error('No se pudo actualizar la asistencia.', error)
    attendanceMessage.value = 'No se pudo actualizar tu asistencia. Inténtalo de nuevo.'
  }
}

function saveReminderForSelectedEvent() {
  const event = eventoSeleccionado.value
  const user = account.value
  if (!event || !user?.email) {
    attendanceMessage.value = 'Inicia sesión para guardar un recordatorio.'
    return
  }

  try {
    reminders.value = saveEventReminder(user.email, event.id)
    reminderError.value = ''
    attendanceMessage.value = 'El recordatorio aparece en esta página y quedó guardado en tu cuenta.'
  } catch (error) {
    console.error('No se pudo guardar el recordatorio.', error)
    attendanceMessage.value = 'No se pudo guardar el recordatorio. Inténtalo de nuevo.'
  }
}

function removeSavedReminder(eventId: string) {
  const email = account.value?.email
  if (!email) return

  try {
    reminders.value = removeEventReminder(email, eventId)
    attendanceMessage.value = 'Se quitó el recordatorio.'
  } catch (error) {
    console.error('No se pudo quitar el recordatorio.', error)
    reminderError.value = 'No se pudo quitar el recordatorio. Inténtalo de nuevo.'
  }
}

function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'full',
    timeStyle: 'short',
  }).format(new Date(value))
}

onMounted(() => {
  window.addEventListener('cuenta-actualizada', refreshAccount)
  refreshAccount()
})
onBeforeUnmount(() => window.removeEventListener('cuenta-actualizada', refreshAccount))

try {
  events.value = loadEvents()
} catch (error) {
  console.error('No se pudieron cargar los eventos.', error)
  loadError.value = 'No se pudieron cargar los eventos guardados.'
  events.value = [...initialEvents]
}
</script>

<template>
  <main class="events-page">
    <header class="events-heading">
      <div>
        <h2 class="events-title">Calendario de eventos</h2>
      </div>
    </header>

    <p v-if="loadError" class="event-error" role="alert">{{ loadError }}</p>

    <div class="calendar-layout">
      <section class="event-filters" aria-label="Filtros de eventos">
        <label>
          Importancia
          <select v-model="importanceFilter">
            <option value="">Todas</option>
            <option>Alta</option>
            <option>Media</option>
            <option>Baja</option>
          </select>
        </label>
        <div class="topic-filter-group" role="group" aria-label="Filtrar por temática">
          <span class="filter-label">Temática</span>
          <div class="topic-filter-buttons">
            <button
              type="button"
              class="topic-filter-button topic-filter-button--all"
              :aria-pressed="!topicFilter"
              @click="topicFilter = ''"
            >
              <v-icon icon="mdi-view-grid-outline" size="16" aria-hidden="true" />
              Todas
            </button>
            <button
              v-for="topic in topics"
              :key="topic"
              type="button"
              class="topic-filter-button topic-filter-button--topic"
              :style="{
                '--topic-color': colorForTopic(topic),
                '--topic-tint': `${colorForTopic(topic)}24`,
              }"
              :aria-pressed="topicFilter === topic"
              @click="topicFilter = topic"
            >
              <v-icon :icon="iconForTopic(topic)" size="16" aria-hidden="true" />
              {{ topic }}
            </button>
          </div>
        </div>
        <button class="secondary-button" type="button" @click="resetFilters">
          <v-icon icon="mdi-filter-remove-outline" size="16" aria-hidden="true" />
          Limpiar filtros
        </button>
      </section>

      <section class="calendar-card" aria-label="Calendario de eventos">
        <v-calendar
          v-model="selectedDate"
          color="primary"
          :events="calendarEvents"
          event-overlap-mode="stack"
          type="month"
        >
          <template #event="{ event }">
            <button
              v-if="isCalendarEvent(event)"
              type="button"
              class="custom-event-chip"
              :style="{
                color: event.color,
                backgroundColor: `${event.color}24`,
                borderLeftColor: event.color,
              }"
              @click.stop="openEvent(event)"
            >
              <v-icon :icon="iconForTopic(event.topic)" size="14" aria-hidden="true" />
              {{ event.title }}
            </button>
          </template>
        </v-calendar>
        <p v-if="!filteredEvents.length" class="empty-events">
          No hay eventos que coincidan con los filtros seleccionados.
        </p>
      </section>
    </div>

    <section v-if="isAdministrator" class="admin-event-manager" aria-label="Administrar eventos">
      <div class="admin-event-actions">
        <button
          type="button"
          class="primary-button"
          aria-controls="admin-event-panel"
          :aria-expanded="adminPanel === 'create'"
          @click="openAdminPanel('create')"
        >
          <v-icon icon="mdi-calendar-plus" size="18" aria-hidden="true" />
          Crear evento
        </button>
        <button
          type="button"
          class="secondary-button"
          aria-controls="admin-event-panel"
          :aria-expanded="adminPanel === 'edit'"
          @click="openAdminPanel('edit')"
        >
          <v-icon icon="mdi-pencil-outline" size="18" aria-hidden="true" />
          Editar evento
        </button>
      </div>

      <section
        v-if="adminPanel"
        id="admin-event-panel"
        class="admin-event-card"
        aria-labelledby="admin-event-title"
      >
        <div class="section-heading">
          <div>
            <p class="eyebrow">ADMINISTRACIÓN</p>
            <h2 id="admin-event-title">{{ editingEventId ? 'Editar evento' : 'Crear evento' }}</h2>
          </div>
        </div>

        <label v-if="adminPanel === 'edit'" class="event-edit-selector">
          Evento a editar
          <select v-model="selectedEditEventId" :disabled="!orderedEvents.length" @change="selectEventForEditing">
            <option value="">Selecciona un evento</option>
            <option v-for="event in orderedEvents" :key="event.id" :value="event.id">
              {{ event.title }} · {{ formatDateTime(event.startsAt) }}
            </option>
          </select>
        </label>
        <p v-if="adminPanel === 'edit' && !orderedEvents.length" class="empty-admin-events">
          No hay eventos disponibles para editar.
        </p>

        <form v-if="adminPanel === 'create' || editingEventId" class="event-form" @submit.prevent="addEvent">
          <label>
            Nombre del evento
            <input v-model="eventForm.title" type="text" required maxlength="120">
          </label>
          <label>
            Temática
            <select v-model="eventForm.topic" required>
              <option v-for="topic in eventTopicOptions" :key="topic" :value="topic">
                {{ topic }}
              </option>
            </select>
          </label>
          <label>
            Fecha y hora de inicio
            <input v-model="eventForm.startsAt" type="datetime-local" required>
          </label>
          <label>
            Fecha y hora de fin
            <input v-model="eventForm.endsAt" type="datetime-local" required>
          </label>
          <label>
            Importancia
            <select v-model="eventForm.importance">
              <option>Alta</option>
              <option>Media</option>
              <option>Baja</option>
            </select>
          </label>
          <label>
            Lugar o plataforma
            <input v-model="eventForm.location" type="text" required maxlength="120">
          </label>
          <label class="description-field">
            Descripción
            <textarea v-model="eventForm.description" rows="3" maxlength="500"></textarea>
          </label>
          <p v-if="eventError" class="event-error" role="alert">{{ eventError }}</p>
          <div class="event-form-actions">
            <button class="primary-button" type="submit">
              <v-icon
                :icon="editingEventId ? 'mdi-content-save-edit-outline' : 'mdi-content-save-outline'"
                size="18"
                aria-hidden="true"
              />
              {{ editingEventId ? 'Guardar cambios' : 'Guardar evento' }}
            </button>
            <button
              v-if="editingEventId"
              class="remove-event-button"
              type="button"
              @click="removeEditingEvent"
            >
              <v-icon icon="mdi-delete-outline" size="18" aria-hidden="true" />
              Eliminar evento
            </button>
            <button class="secondary-button" type="button" @click="cancelEditingEvent">
              <v-icon icon="mdi-close-circle-outline" size="18" aria-hidden="true" />
              Cancelar
            </button>
          </div>
        </form>
        <p v-if="eventError && !editingEventId && adminPanel === 'edit'" class="event-error" role="alert">
          {{ eventError }}
        </p>
      </section>
    </section>

    <section v-if="account" class="reminders-section" aria-labelledby="reminders-title">
      <header class="reminders-heading">
        <div>
          <p class="eyebrow">Mis Recordatorios</p>
        </div>
        <span>{{ savedReminderEvents.length }} guardados</span>
      </header>
      <p v-if="reminderError" class="event-error" role="alert">{{ reminderError }}</p>
      <p v-else-if="!savedReminderEvents.length" class="empty-reminders">
        Guarda un evento para verlo aquí.
      </p>
      <div v-else class="reminders-list">
        <article
          v-for="{ reminder, event } in savedReminderEvents"
          :key="`${reminder.email}-${reminder.eventId}`"
          class="reminder-card"
          :style="{ borderLeftColor: colorForTopic(event.topic) }"
        >
          <div>
            <strong>
              <v-icon :icon="iconForTopic(event.topic)" size="20" aria-hidden="true" />
              {{ event.title }}
            </strong>
            <span>{{ formatDateTime(event.startsAt) }} · {{ event.location }}</span>
          </div>
          <button type="button" class="remove-event-button" @click="removeSavedReminder(event.id)">
            <v-icon icon="mdi-delete-outline" size="18" aria-hidden="true" />
            Quitar
          </button>
        </article>
      </div>
    </section>

    <v-dialog v-model="dialogAbierto" max-width="520">
      <v-card v-if="eventoSeleccionado" class="event-modal-card">
        <v-card-title class="modal-header">
          <span
            class="modal-badge"
            :style="{
              color: colorForTopic(eventoSeleccionado.topic),
              backgroundColor: `${colorForTopic(eventoSeleccionado.topic)}24`,
            }"
          >
            <v-icon :icon="iconForTopic(eventoSeleccionado.topic)" size="14" aria-hidden="true" />
            {{ eventoSeleccionado.importance }} · {{ eventoSeleccionado.topic }}
          </span>
          <h2 class="modal-title">{{ eventoSeleccionado.title }}</h2>
        </v-card-title>

        <v-card-text class="modal-body">
          <div class="info-row">
            <strong>Inicio</strong>
            <span>{{ formatDateTime(eventoSeleccionado.startsAt) }}</span>
          </div>
          <div class="info-row">
            <strong>Fin</strong>
            <span>{{ formatDateTime(eventoSeleccionado.endsAt) }}</span>
          </div>
          <div class="info-row">
            <strong>Lugar</strong>
            <span>{{ eventoSeleccionado.location }}</span>
          </div>
          <div class="info-row description-box">
            <strong>Descripción</strong>
            <p>{{ eventoSeleccionado.description || 'Sin descripción adicional.' }}</p>
          </div>
          <div class="info-row">
            <strong>Asistentes</strong>
            <span>{{ eventoSeleccionado.attendeeEmails.length }}</span>
          </div>

          <p v-if="!account" class="login-required">
            <span>Para registrar tu asistencia necesitas tener una sesión iniciada.</span>
            <RouterLink :to="{ name: 'cuenta' }">Iniciar sesión</RouterLink>
          </p>
          <div v-else class="event-actions">
            <v-btn
              color="primary"
              variant="flat"
              :prepend-icon="usuarioAsiste ? 'mdi-account-cancel-outline' : 'mdi-account-check-outline'"
              @click="toggleAttendance"
            >
              {{ usuarioAsiste ? 'Cancelar asistencia' : 'Confirmar asistencia' }}
            </v-btn>
            <v-btn
              color="secondary"
              variant="tonal"
              :prepend-icon="reminders.some((reminder) => reminder.eventId === eventoSeleccionado?.id) ? 'mdi-bell-check-outline' : 'mdi-bell-plus-outline'"
              @click="saveReminderForSelectedEvent"
            >
              {{ reminders.some((reminder) => reminder.eventId === eventoSeleccionado?.id) ? 'Recordatorio guardado' : 'Guardar recordatorio' }}
            </v-btn>
          </div>
          <p v-if="attendanceMessage" class="attendance-message" role="status">{{ attendanceMessage }}</p>
          <p v-if="eventError" class="event-error" role="alert">{{ eventError }}</p>
        </v-card-text>

        <v-card-actions class="modal-actions">
          <v-btn
            v-if="isAdministrator"
            color="secondary"
            variant="text"
            @click="startEditingEvent(eventoSeleccionado); dialogAbierto = false"
          >
            Editar evento
          </v-btn>
          <v-btn v-if="isAdministrator" color="error" variant="text" @click="removeEvent(eventoSeleccionado.id)">
            Eliminar evento
          </v-btn>
          <v-spacer />
          <v-btn color="primary" variant="flat" @click="dialogAbierto = false">Cerrar</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </main>
</template>

<style scoped>
.events-page {
  container-type: inline-size;
  width: calc(100% - 50px);
  min-height: calc(100vh - 68px);
  min-width: 0;
  margin: 0 auto;
  padding: 32px 0 56px;
  color: #f5f4fb;
  text-align: left;
}

.events-heading {
  margin-bottom: 24px;
}

.eyebrow {
  margin: 0 0 8px;
  color: #71e2ff;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 2px;
}

.events-title {
  margin: 0 0 10px;
  color: #f5f4fb;
  font-size: 28px;
  letter-spacing: normal;
}

.events-heading p:last-child {
  color: #cbc9d7;
  font-size: 14px;
}

.admin-event-card,
.event-filters,
.calendar-card {
  margin-bottom: 20px;
  padding: 20px;
  background: #20202b;
  border: 10px solid #383846;
  border-radius: 16px;
}

.section-heading h2 {
  margin: 0 0 16px;
  color: #f5f4fb;
  font-size: 21px;
}

.admin-event-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 16px;
}

.admin-event-card {
  border-width: 1px;
}

.event-form {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.event-form label,
.event-filters label,
.event-edit-selector {
  display: grid;
  gap: 7px;
  color: #cbc9d7;
  font-size: 12px;
  font-weight: 650;
}

.event-form input,
.event-form select,
.event-form textarea,
.event-filters input,
.event-filters select,
.event-edit-selector select {
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  padding: 13px 15px;
  color: #f5f4fb;
  background: #11111a;
  border: 1px solid #383846;
  border-radius: 7px;
  font: inherit;
}

.event-form textarea {
  resize: vertical;
}

.description-field {
  grid-column: 1 / -1;
}

.primary-button,
.secondary-button,
.remove-event-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 40px;
  padding: 9px 14px;
  border: 0;
  border-radius: 8px;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}

.primary-button {
  justify-self: start;
  color: #17111a;
  background: #71e2ff;
}

.event-form-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.event-form-actions {
  grid-column: 1 / -1;
}

.event-form-actions .secondary-button {
  justify-self: start;
}

.primary-button:hover,
.secondary-button:hover {
  background: #a4efff;
}

.event-error {
  grid-column: 1 / -1;
  margin: 0;
  color: #ff9dbf;
  font-size: 13px;
}

.empty-admin-events {
  margin: 14px 0 0;
  color: #cbc9d7;
  font-size: 13px;
}

.remove-event-button {
  flex: 0 0 auto;
  min-height: 32px;
  color: #ff9dbf;
  background: rgba(255, 112, 173, 0.1);
  font-size: 12px;
}

.event-filters {
  display: flex;
  grid-area: filters;
  align-items: stretch;
  flex-direction: column;
  gap: 16px;
  margin-bottom: 0;
  padding: 0;
  background: transparent;
  border: 0;
  border-radius: 0;
}

.event-filters > label {
  width: 100%;
}

.event-filters select {
  min-height: 36px;
  padding: 8px 10px;
}

.filter-label {
  color: #cbc9d7;
  font-size: 12px;
  font-weight: 650;
}

.topic-filter-group {
  display: grid;
  gap: 7px;
}

.topic-filter-buttons {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 7px;
}

.topic-filter-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  width: 100%;
  min-height: 36px;
  padding: 7px 12px;
  color: #cbc9d7;
  background: #11111a;
  border: 1px solid #383846;
  border-radius: 8px;
  font: inherit;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 140ms ease, border-color 140ms ease;
}

.topic-filter-button--all[aria-pressed='true'] {
  color: #f5f4fb;
  background: #383846;
}

.topic-filter-button--topic {
  color: var(--topic-color);
  border-color: var(--topic-color);
}

.topic-filter-button--topic[aria-pressed='true'] {
  background: var(--topic-tint);
}

.secondary-button {
  color: #f5f4fb;
  background: #383846;
  font-size: 12px;
}

.event-filters > .secondary-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
}

.calendar-layout {
  display: grid;
  grid-template-areas: "calendar filters";
  grid-template-columns: minmax(0, 1fr) 190px;
  align-items: start;
  gap: 16px;
  margin-bottom: 20px;
}

.calendar-card {
  grid-area: calendar;
  min-width: 0;
  margin-bottom: 0;
  overflow: hidden;
  padding: 12px;
  border-width: 1px;
  border-right: 0;
}

.calendar-card :deep(.v-calendar__container) {
  display: flex;
  height: clamp(500px, 72vh, 680px);
  flex-direction: column;
  border-right: 0;
}

.calendar-card :deep(.v-calendar-month__days) {
  min-height: 0;
  grid-auto-rows: minmax(0, 1fr);
}

.calendar-card :deep(.v-calendar-month__day) {
  min-height: 0;
  overflow: hidden;
}

.calendar-card :deep(.v-calendar__container),
.calendar-card :deep(.v-calendar-month__day),
.calendar-card :deep(.v-calendar-weekly__head-weekday-with-weeknumber),
.calendar-card :deep(.v-calendar-month__weeknumber) {
  border-color: #383846;
}

.calendar-card :deep(.v-calendar-weekly__day-alldayevents-container:empty) {
  display: none;
}

.calendar-card :deep(.v-calendar-weekly__day-content) {
  min-height: 0;
  flex: 1;
}

.calendar-card :deep(.v-calendar-weekly__day-label .v-btn) {
  width: 22px;
  height: 22px;
  min-width: 22px;
  min-height: 22px;
  padding: 0;
  font-size: 10px;
}

.custom-event-chip {
  display: flex;
  align-items: center;
  gap: 4px;
  width: 100%;
  overflow: hidden;
  padding: 2px 4px;
  border: 0;
  border-left: 3px solid;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 650;
  line-height: 1.2;
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: pointer;
}

.empty-events {
  padding: 22px;
  color: #cbc9d7;
  text-align: center;
}

.reminders-section {
  margin-bottom: 28px;
  padding: 20px;
  background: #20202b;
  border: 1px solid #383846;
  border-radius: 16px;
}

.reminders-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 14px;
}

.reminders-heading h2 {
  margin: 0;
  color: #f5f4fb;
  font-size: 21px;
}

.reminders-heading > span {
  color: #a7a5b5;
  font-size: 12px;
}

.empty-reminders {
  margin: 0;
  color: #a7a5b5;
  font-size: 14px;
}

.reminders-list {
  display: grid;
  gap: 9px;
}

.reminder-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 12px 14px;
  background: #11111a;
  border-left: 3px solid;
  border-radius: 8px;
}

.reminder-card div {
  display: grid;
  min-width: 0;
  gap: 5px;
}

.reminder-card strong {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  overflow: hidden;
  color: #f5f4fb;
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.reminder-card span {
  color: #aaa5b7;
  font-size: 12px;
}

.event-modal-card {
  padding: 8px;
  color: #f5f4fb !important;
  background: #20202b !important;
  border: 1px solid #383846;
  border-radius: 16px !important;
}

.modal-header {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  white-space: normal;
}

.modal-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
}

.modal-title {
  margin: 0;
  color: #f5f4fb;
  font-size: 1.25rem;
  line-height: 1.3;
}

.modal-body {
  display: flex;
  flex-direction: column;
  gap: 14px;
  color: #cbc9d7;
  font-size: 14px;
}

.info-row {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.info-row strong {
  color: #f5f4fb;
  font-size: 12px;
  letter-spacing: 0.4px;
  text-transform: uppercase;
}

.description-box p {
  margin: 4px 0 0;
  line-height: 1.5;
}

.event-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 2px;
}

.attendance-message {
  margin: 0;
  color: #71e2ff;
  font-size: 12px;
}

.login-required {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  width: 100%;
  min-height: 68px;
  margin: 0;
  padding: 10px 16px;
  color: #aaa4bb;
  background: rgba(12, 12, 20, 0.92);
  border: 1px solid rgba(113, 226, 255, 0.55);
  border-radius: 4px;
  box-shadow: inset 0 0 18px rgba(113, 226, 255, 0.025);
  font-size: 14px;
  font-weight: 600;
  line-height: 1.45;
  text-align: left;
  text-transform: uppercase;
  letter-spacing: 0.35px;
}

.login-required a {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  min-width: 170px;
  min-height: 44px;
  box-sizing: border-box;
  padding: 9px 18px;
  color: #24101d;
  background: #ff70ad;
  border: 1px solid #ff70ad;
  border-radius: 4px;
  font-size: 13px;
  font-weight: 800;
  line-height: 1;
  text-decoration: none;
  text-transform: uppercase;
  letter-spacing: 0.3px;
  transition: border-color 0.2s, background 0.2s, transform 0.2s;
}

.login-required a:hover,
.login-required a:focus-visible {
  color: #24101d;
  background: #ffb0cf;
  border-color: #ffb0cf;
  transform: translateY(-1px);
}

@media (max-width: 760px) {
  .login-required {
    align-items: stretch;
    flex-direction: column;
    gap: 8px;
  }

  .login-required a {
    width: 100%;
  }
}

.modal-actions {
  flex-wrap: wrap;
}

@container (max-width: 700px) {
  .calendar-layout {
    grid-template-areas:
      "filters"
      "calendar";
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 680px) {
  .events-page {
    padding: 24px 0 56px;
  }

  .admin-event-card {
    padding: 14px;
  }

  .event-form {
    grid-template-columns: 1fr;
  }

  .event-filters {
    gap: 10px;
  }

  .event-filters > label,
  .topic-filter-group {
    width: 100%;
  }

  .calendar-card :deep(.v-calendar__container) {
    height: 460px;
  }

  .calendar-card :deep(.v-calendar-weekly__day-label .v-btn) {
    width: 18px;
    height: 18px;
    min-width: 18px;
    min-height: 18px;
    font-size: 9px;
  }

  .description-field {
    grid-column: auto;
  }
}
</style>
