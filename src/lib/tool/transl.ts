import { transl as sharedTransl } from '@i18n'
import { ACTIVE_LOCALE_KEY }      from 'config/locale.config'

type   SharedLocaleKey = Parameters<typeof sharedTransl>[0]
type   ClientLocale    = AppLocale['client']
// These connection messages were added to the client after the reachable shared
// locale revision. Keep them typed until they are added to the shared catalog.
const connectionMessages = {
  'error.offline': 'You appear to be offline. Check your connection.',
  'error.server_unavailable': 'The server is unavailable. Please try again.',
  'error.request_timeout': 'The request timed out. Please try again.',
  'message.connection_restored': 'Connection restored.'
} as const
export type LocaleKey = NestedKeys<ClientLocale> | keyof typeof connectionMessages
/**
 * Retrieves a localized message based on the provided key and optional parameters.
 *
 * The function navigates through a nested object structure (assumed to be `en`)
 * using the dot-separated `key` to find the corresponding message. If the message
 * is found and is a string, it replaces placeholders in the format `{param}` with
 * the values provided in the `params` object.
 *
 * @param key {LocaleKey} - A dot-separated string representing the path to the desired message
 *                          in the localization object.
 * @param params - An optional object containing key-value pairs to replace placeholders
 *                 in the localized message.
 * @param locale - Language
 * @returns The localized message with placeholders replaced, or the original key if
 *          the message is not found or is not a string.
 */
export const transl = (key: LocaleKey, params?: LocaleParams, locale: LocaleLang = ACTIVE_LOCALE_KEY): string =>
  key in connectionMessages ? connectionMessages[key as keyof typeof connectionMessages] : sharedTransl(`client.${key}` as SharedLocaleKey, params, locale)

