import { apiRequest } from 'lib/api'
import type { ApiError } from 'types/model'
export const ADMIN_SESSION_EXPIRED = 'tccp:admin-session-expired'
export const adminRequest = async <T>(path: string, token: string | null, options: RequestInit = {}) => {
  const isMutation = !['GET', 'HEAD'].includes((options.method || 'GET').toUpperCase())
  try { return await apiRequest<T>('/admin' + path, { ...options, token, retries: 0, timeoutMs: isMutation ? 45000 : 12000 }) }
  catch (error) {
    if ((error as ApiError).status === 401) window.dispatchEvent(new Event(ADMIN_SESSION_EXPIRED))
    if (isMutation && (error as ApiError).kind === 'timeout') throw new Error('The server did not confirm the result in time. Refresh the list or check audit history before retrying.')
    throw error
  }
}
export const errorMessage = (error: unknown) => error instanceof Error ? error.message : 'Unable to complete the request. Please retry.'
export const mutation = (body: unknown, method = 'POST'): RequestInit => ({ method, body: JSON.stringify(body) })
