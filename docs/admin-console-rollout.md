# Enable the TCCP admin console

This client change connects the merged tccp-server PR #84 endpoints. Deploying
only the server does not enable the previous client's disabled cards. Merge and
build this client, deploy the generated `dist/` to your existing frontend host,
and ensure the running server also includes PR #84.

## Backend preparation (operator action)

Use a MongoDB replica set or sharded cluster; standalone MongoDB does not support
the required security/audit transactions. Back up and check historical email
normalization/duplicate addresses before rollout. From the built server, with
`DB_URI` set to the target database, run:

```sh
node dist/module/admin/admin.console/initialize.js
```

This initializes required indexes, missing token versions and the shared admin
membership lock. It does not create administrators. An existing active account
must have a populated role whose actions contain `manage:any`.

Configure the server's existing SMTP settings (`SMTP_HOST`, `SMTP_PORT`,
`SMTP_EMAIL`, `SMTP_PASSWORD`, `FROM_NAME`, `FROM_EMAIL`) and these exact client
page URLs (replace the example origin):

```dotenv
TRAINER_INVITE_URL=https://your-client.example/auth/accept-trainer-invitation
ADMIN_PASSWORD_RESET_URL=https://your-client.example/auth/reset-password
CORS_ALLOWED_ORIGIN=https://your-client.example
```

Production security URLs require HTTPS. Allowed origins must match the browser
origin exactly, without a trailing slash, including any non-default port. Include
same-origin frontend addresses here too: cookie-authenticated security mutations
require a trusted Origin. Do not place credentials in VITE variables.

Restart/redeploy the server after changing its environment. Missing SMTP or
trusted URL configuration returns an actionable API error; the client does not
pretend that invitations or resets succeeded. SMTP failures may still revoke
sessions on an admin reset, as specified by the backend.

## Client build and hosting

Initialize the translation submodule (`git submodule update --init --recursive`),
use Node 24, and run `npm ci`, `npm run build`. The client requires no admin feature
flag. Set `VITE_API_BASE_URL` to the deployed API prefix if the default `/api/v1`
proxy is not used. It is a build-time setting; rebuild after changing it.

For cookie authentication, use a same-site HTTPS deployment or reverse proxy
`/api/v1` to the server. The backend's current cookies are not configured for
arbitrary cross-site embedding. Configure CORS on the server for the chosen
frontend origin. Your static host must rewrite application routes such as
`/admin/user` and `/auth/reset-password` to `index.html` so emailed links and
browser refreshes work.

After deployment, sign in again to load current role permissions. Open the account
popover → Admin Console. The console provides:

- Users & roles: server-side search/status/role filters, pagination, role changes,
  suspension/reactivation, password reset emails and session revocation.
- Trainer invitations: creation, delivery/expiry status, renewal/resend, revocation.
- Account security: user lookup and security actions, with confirmations and audit
  reasons. Self role/status changes are disabled. Self reset/revoke signs you out.
- Audit history: paginated security events with target-ID filtering.

The account popover's Settings page also supports changing your own password with
the current password. Use Account → Edit profile for profile changes. Registration creates students only. Account profile updates
exclude email and privileged security fields. Email changes require a separate
verification workflow and are displayed as read-only.

## Security links

Email links contain `#token=...`. The client captures the token before React/router
initialization, immediately strips it from browser history, keeps it in memory,
and submits it only in the acceptance/reset JSON body. The earlier server example paths `/reset-password` and
`/accept-trainer-invitation` are also supported as aliases. Tokens are not placed in
localStorage/sessionStorage or shown in the UI. Refreshing the page after the
fragment is removed loses that token; reopen the original email link, or request
a new one if it is expired/used/replaced. Public token pages work even if another
account is already signed in; they are outside the guest-only route guard.

No analytics/third-party scripts should run on token pages. Configure proxy logs
and referrer policy consistently with the server contract. Invitation acceptance
and password reset require a new sign-in; neither silently authenticates a new
account. Existing account emails must use role assignment, not invitations.

## Verification and limits

`npm test` runs dependency-free contract tests (permission checks, token capture,
expiry derivation, bcrypt byte limits, usernames and audit reasons). CI runs the
full build, lint for the new application files, these tests, and Chromium browser
tests against the production build with a mocked API. Browser coverage exercises
search/pagination, role confirmation, suspension/session revocation, failed SMTP,
invitation lifecycle, token-page acceptance/reset, authorization/session expiry,
audit filtering and student-only registration. Screenshots are saved as a CI
artifact for visual review. The browser runner is installed ephemerally in CI;
local browser verification additionally requires Playwright and Chromium.
Administrative mutations allow up to 45 seconds for SMTP-backed actions and are
never automatically retried. If a result times out, inspect the list/audit history
before retrying because the server may have completed the action.

The client previously referenced an unavailable i18n commit. This change pins the
reachable `d077afa4f88f7bf0aaf41f0eb29673fc45ebd100` revision already used by the
server; no shared translation source is vendored or edited. The four newer
connection-banner messages have typed English fallbacks in the client until the
shared catalog includes them.

Actual deployment, production database initialization, credential configuration,
real email delivery and live end-to-end acceptance must be performed/verified on
your hosting environment. This PR does not have production credentials or change
live infrastructure. The server's existing dependency-audit findings remain a
separate rollout risk. The client CI installation also reports 20 existing
dependency findings (1 low, 11 moderate, 8 high); broad dependency upgrades are
not bundled into this feature change. MFA, permission-definition editing, account deletion,
email changes, automatic email retries and distributed rate limiting remain
outside this client implementation.
