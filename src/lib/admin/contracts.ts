export interface AdminRole { _id: string; name: string; label?: string; actions?: string[] }
export interface AdminUser {
  _id: string; firstname?: string; lastname?: string; username: string; email: string
  role: AdminRole | string | null; organization?: string
  status: 'active' | 'suspended' | 'archived' | 'pending_deletion' | 'deleted'
}
export interface Invitation {
  _id: string; email: string; firstname?: string; lastname?: string
  state: 'pending' | 'sent' | 'failed' | 'accepted' | 'revoked'
  expiresAt: string; sentAt?: string; createdAt: string
}
export interface AuditEvent {
  _id: string; actor?: string; action: string; target: string; createdAt: string
  details?: { reason?: string; before?: { role?: string; status?: string }; after?: { role?: string; status?: string }; email?: string }
}
export interface AdminResult<T> { success: boolean; data: T }
export interface AdminList<T> extends AdminResult<T[]> { pagination: { page: number; limit: number; total: number; pages: number } }
export const validPassword = (password: string) => password.length >= 12 && new TextEncoder().encode(password).length <= 72
export const validUsername = (username: string) => /^[a-zA-Z0-9_.-]{3,60}$/.test(username)
export const invitationStatus = (invite: Invitation, now = Date.now()) =>
  ['pending', 'sent', 'failed'].includes(invite.state) && Date.parse(invite.expiresAt) <= now ? 'expired' : invite.state
export const canManage = (user: { role: unknown } | null | undefined) => {
  const role = user?.role
  return typeof role === 'object' && role !== null && 'actions' in role && Array.isArray(role.actions) && role.actions.includes('manage:any')
}
export const userLabel = (user: AdminUser) => [user.firstname, user.lastname].filter(Boolean).join(' ') || user.username
export const roleLabel = (role: AdminUser['role']) => typeof role === 'object' && role ? role.label || role.name : role || 'Unassigned'
export const reasonValid = (reason: string) => reason.trim().length >= 3 && reason.trim().length <= 500

// Capture once before React effects/router/telemetry run. Remove the bearer
// secret from browser history immediately; keep it only in the page's memory.
export const captureSecurityToken = (location: { hash: string; pathname: string; search: string }, replace: (url: string) => void) => {
  const params = new URLSearchParams(location.hash.replace(/^#/, ''))
  const token = params.get('token') || ''
  if (location.hash) replace(location.pathname + location.search)
  return /^[a-f\d]{64}$/.test(token) ? token : ''
}
