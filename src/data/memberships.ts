import { getCurrentAccount, updateCurrentAccount } from './accounts'
import { PERMISSION_KEYS } from './permissions'

function storageKey(email: string): string {
  return `membresias-activas:${email.trim().toLowerCase()}`
}

export function readActiveMemberships(email: string): string[] {
  const savedMemberships = localStorage.getItem(storageKey(email))
  if (!savedMemberships) return []

  try {
    const parsed: unknown = JSON.parse(savedMemberships)
    if (!Array.isArray(parsed) || !parsed.every((creator) => typeof creator === 'string')) {
      throw new Error('La lista de membresías tiene un formato inválido.')
    }
    return [...new Set(parsed)]
  } catch (error) {
    console.error('No se pudieron leer las membresías.', error)
    throw new Error('No se pudieron leer las membresías.')
  }
}

export function getPurchasedMembershipCount(email: string): number {
  return readActiveMemberships(email).length
}

export function activateMembership(email: string, creator: string): string[] {
  const memberships = new Set(readActiveMemberships(email))
  memberships.add(creator)
  const updatedMemberships = [...memberships]
  localStorage.setItem(storageKey(email), JSON.stringify(updatedMemberships))

  const account = getCurrentAccount()
  if (account?.email === email && !account.permissions.includes(PERMISSION_KEYS.membersOnlyContent)) {
    updateCurrentAccount({
      ...account,
      permissions: [...account.permissions, PERMISSION_KEYS.membersOnlyContent],
    })
  }

  return updatedMemberships
}
