import { permissionsForEmail, type PermissionKey } from './permissions'

export interface AccountProfile {
  nombre: string
  email: string
  permissions: PermissionKey[]
}

interface StoredAccount {
  profile: AccountProfile
  salt: string
  passwordHash: string
}

const accountsStorageKey = 'cuentas-registradas'
const accountSessionKey = 'cuenta-iniciada'
const currentAccountKey = 'datos-cuenta'
const passwordIterations = 120_000

function isAccountProfile(value: unknown): value is AccountProfile {
  if (typeof value !== 'object' || value === null) return false

  const profile = value as Record<string, unknown>
  return (
    typeof profile.nombre === 'string' &&
    typeof profile.email === 'string' &&
    Array.isArray(profile.permissions) &&
    profile.permissions.every((permission) => typeof permission === 'string')
  )
}

function isStoredAccount(value: unknown): value is StoredAccount {
  if (typeof value !== 'object' || value === null) return false

  const account = value as Record<string, unknown>
  return (
    isAccountProfile(account.profile) &&
    typeof account.salt === 'string' &&
    typeof account.passwordHash === 'string'
  )
}

function readAccounts(): StoredAccount[] {
  const savedAccounts = localStorage.getItem(accountsStorageKey)
  if (!savedAccounts) return []

  try {
    const parsed: unknown = JSON.parse(savedAccounts)
    if (!Array.isArray(parsed) || !parsed.every(isStoredAccount)) {
      throw new Error('El registro de cuentas tiene un formato inválido.')
    }

    return parsed
  } catch (error) {
    console.error('No se pudieron leer las cuentas registradas.', error)
    throw new Error('No se pudieron leer las cuentas registradas.')
  }
}

function encodeBytes(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

function decodeBytes(value: string): Uint8Array {
  return Uint8Array.from(atob(value), (character) => character.charCodeAt(0))
}

async function hashPassword(password: string, salt: Uint8Array): Promise<string> {
  if (!globalThis.crypto?.subtle) {
    throw new Error('El navegador no permite verificar contraseñas en este origen.')
  }

  const saltBytes = new Uint8Array(salt.byteLength)
  saltBytes.set(salt)
  const passwordKey = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const digest = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: saltBytes, iterations: passwordIterations, hash: 'SHA-256' },
    passwordKey,
    256,
  )

  return encodeBytes(new Uint8Array(digest))
}

function storeCurrentAccount(profile: AccountProfile) {
  localStorage.setItem(currentAccountKey, JSON.stringify(profile))
  localStorage.setItem(accountSessionKey, 'true')
}

export async function registerAccount(
  profile: Omit<AccountProfile, 'permissions'>,
  password: string,
): Promise<AccountProfile> {
  const email = profile.email.trim().toLowerCase()
  const accounts = readAccounts()

  if (accounts.some((account) => account.profile.email === email)) {
    throw new Error('Ya existe una cuenta con ese correo electrónico.')
  }
  if (password.length < 6) {
    throw new Error('La contraseña debe tener al menos 6 caracteres.')
  }

  const salt = crypto.getRandomValues(new Uint8Array(16))
  const accountProfile: AccountProfile = {
    ...profile,
    email,
    permissions: permissionsForEmail(email),
  }
  const account: StoredAccount = {
    profile: accountProfile,
    salt: encodeBytes(salt),
    passwordHash: await hashPassword(password, salt),
  }

  localStorage.setItem(accountsStorageKey, JSON.stringify([...accounts, account]))
  storeCurrentAccount(accountProfile)
  return accountProfile
}

export async function loginAccount(email: string, password: string): Promise<AccountProfile> {
  const normalizedEmail = email.trim().toLowerCase()
  const account = readAccounts().find((entry) => entry.profile.email === normalizedEmail)

  if (!account) throw new Error('El correo o la contraseña no son correctos.')

  try {
    const passwordHash = await hashPassword(password, decodeBytes(account.salt))
    if (passwordHash !== account.passwordHash) {
      throw new Error('El correo o la contraseña no son correctos.')
    }
  } catch (error) {
    if (error instanceof Error && error.message === 'El correo o la contraseña no son correctos.') {
      throw error
    }
    console.error('No se pudo verificar la contraseña.', error)
    throw new Error('No se pudo verificar la contraseña.')
  }

  storeCurrentAccount(account.profile)
  return account.profile
}

export function getCurrentAccount(): AccountProfile | null {
  if (localStorage.getItem(accountSessionKey) !== 'true') return null
  const savedAccount = localStorage.getItem(currentAccountKey)
  if (!savedAccount) return null

  try {
    const parsed: unknown = JSON.parse(savedAccount)
    if (!isAccountProfile(parsed)) {
      throw new Error('El perfil guardado tiene un formato inválido.')
    }
    return parsed
  } catch (error) {
    console.error('No se pudo leer el perfil actual.', error)
    return null
  }
}

export function updateCurrentAccount(profile: AccountProfile) {
  storeCurrentAccount(profile)
  const accounts = readAccounts()
  const updatedAccounts = accounts.map((account) =>
    account.profile.email === profile.email ? { ...account, profile } : account,
  )
  localStorage.setItem(accountsStorageKey, JSON.stringify(updatedAccounts))
}

export function logoutAccount() {
  localStorage.removeItem(accountSessionKey)
  localStorage.removeItem(currentAccountKey)
}
