# Shared UI localization

The client reads its typed messages from the `src/shared/i18n` submodule of
`ballyalley-o/tccp-i18n`. Merge [tccp-i18n PR #1](https://github.com/ballyalley-o/tccp-i18n/pull/1) before this client PR.
Initialize the pinned revision with `git submodule update --init --recursive`.

Set `VITE_LOCALE_LANG=en`, `es`, `fr`, or `ja` before building. This remains the
existing build-time locale setting; changing it requires rebuilding/redeploying.
This change does not add a runtime language selector.

The shared catalog now contains the admin console/bootcamp-management labels,
account security/recovery forms and validation, status chips, built-in role names,
audit action names, accessibility labels, notices and connection messages. English
fallback messages have been removed from the client. Dates use the configured
locale. Notices use named placeholders so translators can reorder names, counts,
courses and email addresses without concatenating English sentence fragments.

Run `npm run locale:check` to check all locale keys and placeholders, validate
literal `transl(...)` calls throughout the client, and reject hardcoded JSX text
or label/title/helper/placeholder/accessibility attributes in admin/account and
bootcamp-management screens. Typed label maps cover dynamic statuses, built-in
roles, audit action codes and pagination. For these keys, add all four translations
in tccp-i18n and advance the client's submodule pin together.

User names, custom role labels, course titles, audit reasons, IDs and other
server-provided content are data and are not translated. Unrecognized role/action
values remain readable. Server-provided free-text errors are still controlled by
the server's own localization support. Legacy course-editor copy outside the
admin/account/bootcamp-management screens is not rewritten in this change.

CI runs locale checks before the build and retains the existing English browser
regression suite. A French production-build smoke test checks translated admin
headings, status chips, role names and password-reset fields. The shared package
checks all four catalogs for key/placeholder parity and literal interpolation.
