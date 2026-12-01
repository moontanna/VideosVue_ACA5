import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import Eventos from '../Eventos.vue'

vi.mock('vuetify/labs/VCalendar', () => ({
  VCalendar: { template: '<div />' },
}))

const wrappers: VueWrapper[] = []

function renderEvents(canManageEvents = true) {
  const wrapper = mount(Eventos, {
    props: { canManageEvents },
    global: {
      stubs: {
        VCalendar: true,
        RouterLink: { template: '<a><slot /></a>' },
        'v-icon': true,
        'v-dialog': true,
        'v-card': true,
        'v-card-title': true,
        'v-card-text': true,
        'v-card-actions': true,
        'v-btn': true,
        'v-spacer': true,
      },
    },
  })
  wrappers.push(wrapper)
  return wrapper
}

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  wrappers.splice(0).forEach((wrapper) => wrapper.unmount())
  localStorage.clear()
})

describe('Eventos administration', () => {
  it('only shows the create and edit controls to administrators', () => {
    const wrapper = renderEvents(false)

    expect(wrapper.find('.admin-event-manager').exists()).toBe(false)
  })

  it('opens the creation form from the button below the calendar', async () => {
    const wrapper = renderEvents()

    await wrapper.get('.admin-event-actions button').trigger('click')

    expect(wrapper.find('form.event-form').exists()).toBe(true)
    expect(wrapper.find('.event-edit-selector').exists()).toBe(false)
  })

  it('limits event topics to games, videos, and community', async () => {
    const wrapper = renderEvents()

    await wrapper.get('.admin-event-actions button').trigger('click')

    const topicSelect = wrapper.get('.event-form label:nth-child(2) select')
    expect(topicSelect.findAll('option').map((option) => option.text())).toEqual([
      'Juegos',
      'Videos',
      'Comunidad',
    ])
    expect((topicSelect.element as HTMLSelectElement).value).toBe('Juegos')
  })

  it('loads the signed-in account reminders when the view opens', async () => {
    localStorage.setItem('cuenta-iniciada', 'true')
    localStorage.setItem('datos-cuenta', JSON.stringify({
      nombre: 'Cuenta de prueba',
      email: 'test@example.com',
      permissions: [],
    }))
    localStorage.setItem('orbital-recordatorios', JSON.stringify([{
      eventId: 'fixture-game-1',
      email: 'test@example.com',
      createdAt: new Date().toISOString(),
    }]))

    const wrapper = renderEvents()
    await wrapper.vm.$nextTick()

    expect(wrapper.get('.reminders-heading > span').text()).toBe('1 guardados')
    expect(wrapper.get('.reminder-card strong').text()).toContain('Estreno:')
  })

  it('shows the selected event details in the edit form', async () => {
    const wrapper = renderEvents()

    await wrapper.get('.admin-event-actions button.secondary-button').trigger('click')
    const selector = wrapper.get('.event-edit-selector select')
    const eventOption = selector.findAll('option')[1]
    const eventTitle = eventOption.text().split(' · ')[0]

    await selector.setValue(eventOption.attributes('value'))

    expect(wrapper.get<HTMLInputElement>('form.event-form input[type="text"]').element.value).toBe(eventTitle)
    expect(wrapper.get('.event-form-actions').text()).toContain('Guardar cambios')
  })
})
