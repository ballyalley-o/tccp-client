import { transl, type LocaleKey } from 'lib/tool'
import type { AdminUser } from './contracts'
const statuses = {
  active: 'status_labels.active', suspended: 'status_labels.suspended', archived: 'status_labels.archived',
  pending_deletion: 'status_labels.pending_deletion', deleted: 'status_labels.deleted', pending: 'status_labels.pending',
  sent: 'status_labels.sent', failed: 'status_labels.failed', accepted: 'status_labels.accepted', revoked: 'status_labels.revoked', expired: 'status_labels.expired'
} as const satisfies Record<string, LocaleKey>
const roles = { guest: 'admin_console.role_guest', admin: 'admin_console.role_admin', trainer: 'admin_console.role_trainer', student: 'admin_console.role_student', user: 'admin_console.role_user' } as const satisfies Record<string, LocaleKey>
const actions = {
  'user.role_changed': 'audit_actions.role_changed', 'user.status_changed': 'audit_actions.status_changed', 'user.sessions_revoked': 'audit_actions.sessions_revoked',
  'password_reset.issued': 'audit_actions.reset_issued', 'password_reset.completed': 'audit_actions.reset_completed',
  'trainer_invitation.issued': 'audit_actions.invitation_issued', 'trainer_invitation.revoked': 'audit_actions.invitation_revoked', 'trainer_invitation.completed': 'audit_actions.invitation_completed',
  'security_email.sent': 'audit_actions.email_sent', 'security_email.failed': 'audit_actions.email_failed', 'user.password_changed': 'audit_actions.password_changed'
} as const satisfies Record<string, LocaleKey>
export const statusLabel = (status: string) => Object.hasOwn(statuses, status) ? transl(statuses[status as keyof typeof statuses]) : status.replaceAll('_', ' ').replace(/^./, letter => letter.toUpperCase())
export const roleLabel = (role: AdminUser['role']) => {
  const name = typeof role === 'object' && role ? role.name : role || ''
  return Object.hasOwn(roles, name) ? transl(roles[name as keyof typeof roles]) : (typeof role === 'object' && role ? role.label || role.name : name) || transl('admin_console.unassigned')
}
export const auditActionLabel = (action: string) => Object.hasOwn(actions, action) ? transl(actions[action as keyof typeof actions]) : action
export const paginationLabel = (type: string, page: number | null, selected: boolean) => {
  if (type === 'page') return transl(selected ? 'admin_console.page' : 'admin_console.go_page', { page: page || 1 })
  const keys = { next: 'admin_console.next_page', previous: 'admin_console.previous_page', first: 'admin_console.first_page', last: 'admin_console.last_page' } as const
  return Object.hasOwn(keys, type) ? transl(keys[type as keyof typeof keys]) : type
}
