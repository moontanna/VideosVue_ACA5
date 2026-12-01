import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import Tienda from '../Tienda.vue'

const mocks = vi.hoisted(() => ({
  addToCart: vi.fn(),
  getCurrentAccount: vi.fn(() => null),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
}))

vi.mock('../../data/cart', () => ({
  addToCart: mocks.addToCart,
  cartCount: 0,
}))

vi.mock('../../data/accounts', () => ({
  getCurrentAccount: mocks.getCurrentAccount,
}))

vi.mock('../../data/tienda', () => ({
  juegosTienda: [
    {
      titulo: 'Hades',
      imagen: '/hades.jpg',
      descripcion: 'Escapa del inframundo.',
      precio: 400,
    },
    {
      titulo: 'Elden Ring',
      imagen: '/elden-ring.jpg',
      descripcion: 'Explora las Tierras Intermedias.',
      precio: 500,
    },
  ],
}))

let wrapper: VueWrapper | undefined

function renderStore() {
  wrapper = mount(Tienda, {
    global: {
      stubs: {
        RouterLink: { template: '<a><slot /></a>' },
      },
    },
  })
  return wrapper
}

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  vi.clearAllMocks()
})

describe('Tienda', () => {
  it('muestra el catálogo de juegos', () => {
    const store = renderStore()

    expect(store.text()).toContain('Juegos destacados')
    expect(store.findAll('.game-card')).toHaveLength(2)
  })

  it('busca un juego por nombre', async () => {
    const store = renderStore()

    await store.get('input[type="search"]').setValue('Hades')

    expect(store.findAll('.game-card')).toHaveLength(1)
    expect(store.text()).toContain('Hades')
  })

  it('pide iniciar sesión antes de agregar un juego', async () => {
    const store = renderStore()

    await store.get('.buy-button').trigger('click')

    expect(store.text()).toContain('Inicia sesión para agregar juegos al carrito.')
    expect(mocks.addToCart).not.toHaveBeenCalled()
  })
})
