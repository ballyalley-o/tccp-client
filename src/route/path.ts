import { pathBuilder } from 'lib/tool'

/**
 * @module
 */
const _DASHBOARD = 'dashboard'
const _AUTH      = 'auth'
const _BOOTCAMP  = 'bootcamp'
const _COURSE    = 'course'
const _USER      = 'user'

/**
 * @submodule
 */
const _ACCOUNT = 'account'

const _ADMIN = 'admin'

const _BOOTCAMP_SLUG = ':bootcampSlug'

export const PATH = {
  ROOT: '/',
  DASHBOARD: pathBuilder(_DASHBOARD),
  ADMIN: {
    ROOT    : pathBuilder(_ADMIN),
    INVITATIONS: pathBuilder(_ADMIN, 'trainer-invitations'),
    SECURITY: pathBuilder(_ADMIN, 'security'),
    AUDIT: pathBuilder(_ADMIN, 'audit-logs'),
    USER    : pathBuilder(_ADMIN, _USER),
    BOOTCAMP: pathBuilder(_ADMIN, _BOOTCAMP)
  },
  AUTH: {
    ROOT    : pathBuilder(_AUTH),
    ACCOUNT : {
      ROOT  : pathBuilder(_AUTH, _ACCOUNT),
      UPDATE: pathBuilder(_AUTH, _ACCOUNT, 'update')
    },
    FORGOT_PASSWORD: pathBuilder(_AUTH, 'forgot-password'),
    RESET_PASSWORD: pathBuilder(_AUTH, 'reset-password'),
    ACCEPT_INVITATION: pathBuilder(_AUTH, 'accept-trainer-invitation'),
    LOG_IN  : pathBuilder(_AUTH, 'log-in'),
    LOG_OUT : pathBuilder(_AUTH, 'log-out'),
    MANAGE  : pathBuilder(_AUTH, 'manage'),
    REGISTER: pathBuilder(_AUTH, 'register'),
    SETTING : pathBuilder(_AUTH, 'setting'),
  },
  BOOTCAMP: {
    ROOT  : pathBuilder(_BOOTCAMP),
    DETAIL: pathBuilder(_BOOTCAMP, _BOOTCAMP_SLUG),
  },
  COURSE: {
    ROOT: pathBuilder(_COURSE),
    DETAIL: pathBuilder(_COURSE, ':courseId'),
  },
}

