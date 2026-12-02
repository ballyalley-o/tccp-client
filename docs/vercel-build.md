# Vercel build: shared locale source

The `@i18n` alias points to `src/shared/i18n/src/index.ts`; its global locale types
come from that same dependency. If the submodule is absent, TypeScript reports
missing `@i18n`, `AppLocale`, `NestedKeys`, `LocaleParams` and `LocaleLang`, followed
by missing CLI imports. Changing aliases or adding dummy type declarations does
not fix the missing source.

The client previously pinned locale commit
`9394abd8f349fabb08f751f166aabfdb68efbc14`, which GitHub could not resolve during
this repair. The gitlink and `scripts/i18n-source.json` now pin the verified merged
catalog commit `ed19fef405d007a32d767a72300a6cb55d24fda2`.

`npm run build`, `npm run dev`, `npm run locale:check` and `npm run locsync` now
prepare the shared source before invoking TypeScript, Vite or the locale CLI.

- With Git metadata, the helper checks that the manifest matches the gitlink and
  initializes the pinned submodule. It never uses `--remote` or force-checkout;
  local edits are preserved.
- Without Git metadata, it fetches the exact public commit into a temporary
  checkout, validates the expected source/type/tool files, and only then copies
  it into the generated dependency directory. No GitHub credentials are required.
- A revision marker permits cache reuse. Missing required files or a damaged/stale
  marker cause restoration. Failed fetches leave an existing cache in place and
  stop the build with a clear error before compilation.

## Vercel settings and redeployment

Merge this fix and deploy the resulting client commit with:

- Framework: Vite
- Node.js: 24.x
- Build command: `npm run build`
- Output directory: `dist`

Use Vercel's redeploy option without the existing build cache for the first retry.
Do not override the build command with bare `tsc` or `vite build`; those bypass the
source preparation. The build logs should contain `i18n source ready:` or
`i18n source restored:` before TypeScript runs.

## Connecting Vercel to Render

The checked-in `vercel.json` forwards `/api/*` to
`https://tccp-server.onrender.com/api/*` before the client-side page fallback.
Vite's development proxy does not run in a deployed static build. The rewrite
keeps browser requests on the frontend origin, including authentication cookies.

Set `VITE_API_BASE_URL` in Vercel to `/api` followed by the exact `API_VERSION`
configured in Render. For example, Render `API_VERSION=/v1` requires
`VITE_API_BASE_URL=/api/v1`; `/v1.0.3` requires `/api/v1.0.3` instead. Do not set
this to localhost or the absolute Render URL when using this proxy.
`VITE_API_PROXY_TARGET` only affects local development.

Set Render `CORS_ALLOWED_ORIGIN` to the exact frontend origin, for example
`https://your-project.vercel.app` (no trailing slash). The backend checks this
origin for authenticated admin mutations as well as CORS. If using a custom
domain, allow that origin too, comma-separated. Never add a wildcard or arbitrary
preview domains to the production allowlist.

Redeploy Render after changing its environment and rebuild/redeploy Vercel after
changing `VITE_API_BASE_URL`. In the browser, open
`https://YOUR-CLIENT/api/YOUR-VERSION/auth/role`: it should return API JSON,
not the frontend HTML or a Vercel 404. Then verify login, reload while signed in,
and an authorized admin action. JSON 404 suggests an API version/path mismatch;
403 on admin actions suggests the frontend origin is missing from the allowlist.
SMTP and email-link URLs require their own deployment configuration.

## Updating the locale dependency later

Choose an existing reachable commit in tccp-i18n. Update BOTH the submodule gitlink
and `scripts/i18n-source.json` to that same full SHA. Commit both together. Run
`npm run locale:check`, `npm run build` and tests before deploying. Never replace
the pin with a moving `main` or `latest` reference in the build helper.

CI deliberately starts without initialized submodules. It also builds a Git-less
`git archive` snapshot with no locale sources, then deletes its type declaration
and builds again to prove partial-cache recovery. Unit tests cover restoration,
cache reuse/corruption, fetch failure, pin drift and preserving local edits.
