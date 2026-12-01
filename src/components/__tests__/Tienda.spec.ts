import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import Tienda from '../Tienda.vue'

const mocks = vi.hoisted(() => ({
  addToCart: vi.fn(),
  routerPush: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mocks.routerPush }),
}))

vi.mock('../../data/cart', () => ({
  addToCart: mocks.addToCart,
  cartCount: 2,
}))

vi.mock('../../data/tienda', () => ({
  juegosTienda: [
    {
      titulo: 'Hades',
      imagen: '/hades.jpg',
      descripcion: 'Escapa del inframundo.',
      precio: 399.8,
      estreno: '17 de septiembre de 2020',
    },
    {
      titulo: 'Elden Ring',
      imagen: '/elden-ring.jpg',
      descripcion: 'Explora las Tierras Intermedias.',
      precio: 799.8,
    },
    {
      titulo: 'Baldur’s Gate 3',
      imagen: '/baldurs-gate.jpg',
      descripcion: 'Aventura en los Reinos Olvidados.',
      precio: 1199.8,
    },
  ],
}))

const wrappers: VueWrapper[] = []

function renderStore() {
  const wrapper = mount(Tienda, {
    global: {
      stubs: {
        RouterLink: { template: '<a><slot /></a>' },
      },
    },
  })
  wrappers.push(wrapper)
  return wrapper
}

afterEach(() => {
  wrappers.splice(0).forEach((wrapper) => wrapper.unmount())
  vi.clearAllMocks()
})

describe('Tienda', () => {
  it('renders the catalog snapshot and current cart count', () => {
    const wrapper = renderStore()

    expect(wrapper.html()).toMatchSnapshot()
    expect(wrapper.text()).toContain('Carrito 2')
  })

  it('filters games by search and price', async () => {
    const wrapper = renderStore()

    await wrapper.get('input[type="search"]').setValue('hades')
    expect(wrapper.findAll('.game-card')).toHaveLength(1)
    expect(wrapper.find('.game-card').text()).toContain('Hades')

    await wrapper.get('input[type="search"]').setValue('')
    await wrapper.findAll('.filters button')[1].trigger('click')
    expect(wrapper.findAll('.game-card')).toHaveLength(1)
    expect(wrapper.find('.game-card').text()).toContain('Hades')
  })

  it('adds a game to the cart and opens its detail page', async () => {
    const wrapper = renderStore()

    await wrapper.find('.buy-button').trigger('click')
    expect(mocks.addToCart).toHaveBeenCalledWith(
      expect.objectContaining({ titulo: 'Hades' }),
    )

    await wrapper.find('.game-card').trigger('click')
    expect(mocks.routerPush).toHaveBeenCalledWith({
      name: 'juegos',
      params: { titulo: 'Hades' },
    })
  })

  it('shows an empty state when no game matches the search', async () => {
    const wrapper = renderStore()

    await wrapper.get('input[type="search"]').setValue('no existe')
    expect(wrapper.findAll('.game-card')).toHaveLength(0)
    expect(wrapper.find('.empty-state').text()).toBe(
      'No encontramos juegos con esos criterios.',
    )
  })
})
