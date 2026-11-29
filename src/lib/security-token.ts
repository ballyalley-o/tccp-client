import { captureSecurityToken } from './admin/contracts'
let value = typeof window !== 'undefined' && ['/auth/reset-password', '/auth/accept-trainer-invitation'].includes(window.location.pathname)
  ? captureSecurityToken(window.location, url => window.history.replaceState(window.history.state, '', url)) : ''
export const securityToken = { get value() { return value }, clear() { value = '' } }
