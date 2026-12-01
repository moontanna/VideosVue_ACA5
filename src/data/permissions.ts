export const PERMISSION_KEYS = {
  manageEvents: 'events:manage',
  membersOnlyContent: 'content:members-only',
} as const

export const ADMINISTRATOR_EMAILS = ['admin@orbital.com'] as const

export type PermissionKey = (typeof PERMISSION_KEYS)[keyof typeof PERMISSION_KEYS]

export function hasPermission(
  permissions: readonly PermissionKey[] | undefined,
  permission: PermissionKey,
): boolean {
  return permissions?.includes(permission) ?? false
}

export function permissionsForEmail(email: string): PermissionKey[] {
  const isAdministrator = ADMINISTRATOR_EMAILS.some(
    (administratorEmail) => administratorEmail === email.trim().toLowerCase(),
  )

  return isAdministrator ? [PERMISSION_KEYS.manageEvents] : []
}
