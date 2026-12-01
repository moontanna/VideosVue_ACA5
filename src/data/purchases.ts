import type { CartItem } from './cart'

export interface PurchaseItem {
  title: string
  quantity: number
  unitPrice: number
}

export interface PurchaseRecord {
  id: string
  email: string
  createdAt: string
  items: PurchaseItem[]
  total: number
}

const purchasesStorageKey = 'orbital-compras'

function isPurchaseRecord(value: unknown): value is PurchaseRecord {
  if (typeof value !== 'object' || value === null) return false

  const purchase = value as Record<string, unknown>
  return (
    typeof purchase.id === 'string' &&
    typeof purchase.email === 'string' &&
    typeof purchase.createdAt === 'string' &&
    typeof purchase.total === 'number' &&
    Array.isArray(purchase.items) &&
    purchase.items.every((item) => {
      if (typeof item !== 'object' || item === null) return false
      const purchaseItem = item as Record<string, unknown>
      return (
        typeof purchaseItem.title === 'string' &&
        typeof purchaseItem.quantity === 'number' &&
        typeof purchaseItem.unitPrice === 'number'
      )
    })
  )
}

function loadPurchases(): PurchaseRecord[] {
  const savedPurchases = localStorage.getItem(purchasesStorageKey)
  if (!savedPurchases) return []

  try {
    const parsed: unknown = JSON.parse(savedPurchases)
    if (!Array.isArray(parsed) || !parsed.every(isPurchaseRecord)) {
      throw new Error('El historial de compras tiene un formato inválido.')
    }
    return parsed
  } catch (error) {
    console.error('No se pudo leer el historial de compras.', error)
    throw new Error('No se pudo leer el historial de compras.')
  }
}

export function getPurchaseHistory(email: string): PurchaseRecord[] {
  const normalizedEmail = email.trim().toLowerCase()
  return loadPurchases()
    .filter((purchase) => purchase.email === normalizedEmail)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function recordPurchase(email: string, cart: CartItem[]): PurchaseRecord {
  const normalizedEmail = email.trim().toLowerCase()
  if (!normalizedEmail || !cart.length) {
    throw new Error('Se requiere una cuenta y un carrito con productos.')
  }

  const items = cart.map(({ game, quantity }) => ({
    title: game.titulo,
    quantity,
    unitPrice: game.precio,
  }))
  const purchase: PurchaseRecord = {
    id: globalThis.crypto?.randomUUID?.() ?? `pedido-${Date.now()}`,
    email: normalizedEmail,
    createdAt: new Date().toISOString(),
    items,
    total: items.reduce((total, item) => total + item.unitPrice * item.quantity, 0),
  }

  localStorage.setItem(purchasesStorageKey, JSON.stringify([...loadPurchases(), purchase]))
  return purchase
}
