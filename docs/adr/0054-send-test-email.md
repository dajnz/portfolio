# ADR-0054: Send test email from the Mail settings tab

- **Status:** Accepted (test-email target input replaced by the global recipient in ADR-0056)
- **Date:** 2026-12-04
- **Source:** user request — the "Test Connection" probe proves the endpoint is reachable but never delivers a message.
- **Supersedes:** —

## Context

ADR-0016 defines the API-based mail transport and the "Test Connection" probe (`POST /admin/settings/test-mail`), which checks reachability and token acceptance with a `GET` and explicitly sends no email. That is not enough to prove the whole path works: the provider may accept a probe request but reject the actual message format, or the sender identity may be invalid. Admins needed a way to trigger a real delivery from the Mail tab and see whether it succeeded.

## Decision

- **New action:** the Mail tab's API Connection group gains a "Send Test Email" row below "Test Connection" — a target email input plus a button. It posts `{ email, settings }` to `POST /admin/settings/send-test-email` (inside the `auth`/`admin` group). The target address is transient UI state, never a persisted setting.
- **Uses the current Mail-tab values**, falling back to the stored settings exactly like the connection probe (an empty submitted token falls back to the stored, decrypted token). The action works on unsaved form values.
- **Forces the API mailer:** a transient `api` mailer is built per call from the resolved endpoint and token (`Mail::build()`), so the result tests the configuration shown on the page and never mutates the configured mailers or the default mailer. The message is sent synchronously (non-queued mailable) so the real delivery result can be reported.
- **Incomplete configuration:** a missing API endpoint, token or from address returns `not_configured` without attempting a send.
- **Response:** `{ data: { ok: boolean, status: 'ok'|'not_configured'|'failed' } }`, mirroring the probe's status shape; transport errors are caught and reported as `failed`. An invalid target address is a `422` validation error. The frontend maps the statuses to success/error toasts.

## Consequences

- Admins can verify the complete delivery path (transport, payload shape, sender identity, target inbox) without leaving Settings; the action does not persist anything.
- The test email requires the API endpoint, token and from address even when the deployment relies on the env-only mailer fallback; the Mail tab is the API transport's configuration surface, so that parity with the probe is intentional.
- The request blocks for the duration of the provider round-trip; the button shows its loading state meanwhile.
- Changes to this action must update the Settings Mail tab spec/mockup, the `settings.send_test_email*`/`mail.test_email*` catalogs and the controller tests.
