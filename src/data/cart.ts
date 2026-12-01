import { computed, ref } from 'vue'
import { juegosTienda, type JuegoTienda } from './tienda'
import { getCurrentAccount } from './accounts'

interface CartEntry {
  titulo: string
  quantity: number
}

export interface CartItem {
  game: JuegoTienda
  quantity: number
}

const storageKey = 'juegos-carrito'

function isCartEntry(value: unknown): value is CartEntry {
  if (typeof value !== 'object' || value === null) return false

  const entry = value as Record<string, unknown>
  return (
    typeof entry.titulo === 'string' &&
    typeof entry.quantity === 'number' &&
    Number.isInteger(entry.quantity) &&
    entry.quantity > 0
  )
}

function loadCart(): CartItem[] {
  try {
    const savedCart = localStorage.getItem(storageKey)
    if (!savedCart) return []

    const parsed: unknown = JSON.parse(savedCart)
    if (!Array.isArray(parsed)) {
      console.error('El carrito guardado tiene un formato inválido.')
      return []
    }

    return parsed.filter(isCartEntry).flatMap((entry) => {
      const game = juegosTienda.find((candidate) => candidate.titulo === entry.titulo)
      return game ? [{ game, quantity: entry.quantity }] : []
    })
  } catch (error) {
    console.error('No se pudo leer el carrito guardado.', error)
    return []
  }
}

const items = ref<CartItem[]>(loadCart())

function persistCart() {
  localStorage.setItem(
    storageKey,
    JSON.stringify(items.value.map(({ game, quantity }) => ({ titulo: game.titulo, quantity }))),
  )
}

export const cartItems = computed(() => items.value)
export const cartCount = computed(() => items.value.reduce((count, item) => count + item.quantity, 0))
export const cartTotal = computed(() =>
  items.value.reduce((total, item) => total + item.game.precio * item.quantity, 0),
)

export function addToCart(game: JuegoTienda) {
  if (!getCurrentAccount()) {
    return false
  }

  const existingItem = items.value.find((item) => item.game.titulo === game.titulo)
  if (existingItem) {
    existingItem.quantity += 1
  } else {
    items.value.push({ game, quantity: 1 })
  }
  persistCart()
  return true
}

export function removeFromCart(title: string) {
  items.value = items.value.filter((item) => item.game.titulo !== title)
  persistCart()
}

export function clearCart() {
  items.value = []
  persistCart()
}

export function setCartQuantity(title: string, quantity: number) {
  const item = items.value.find((entry) => entry.game.titulo === title)
  if (!item) return

  const normalizedQuantity = Math.floor(quantity)
  if (normalizedQuantity <= 0) {
    removeFromCart(title)
    return
  }

  item.quantity = normalizedQuantity
  persistCart()
}
