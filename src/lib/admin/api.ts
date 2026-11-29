import { apiRequest } from 'lib/api'
import type { ApiError } from 'types/model'
export const ADMIN_SESSION_EXPIRED = 'tccp:admin-session-expired'
export const adminRequest = async <T>(path: string, token: string | null, options: RequestInit = {}) => {
  try { return await apiRequest<T>('/admin' + path, { ...options, token, retries: 0 }) }
  catch (error) {
    if ((error as ApiError).status === 401) window.dispatchEvent(new Event(ADMIN_SESSION_EXPIRED))
    throw error
  }
}
export const errorMessage = (error: unknown) => error instanceof Error ? error.message : 'Unable to complete the request. Please retry.'
export const mutation = (body: unknown, method = 'POST'): RequestInit => ({ method, body: JSON.stringify(body) })
