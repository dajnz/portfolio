# ADR-0055: Notisend mail API payload contract

- **Status:** Accepted
- **Date:** 2026-12-04
- **Source:** user report — the test email always failed with a generic error although a raw `POST` to the provider worked.
- **Supersedes:** the generic `{from, to, ...}` payload shape in ADR-0016 (the API-transport decision itself stands)

## Context

ADR-0016 introduced the API transport with a generic Mailgun/Mailchimp-style JSON payload `{from, to, subject, html, text}`. The deployed provider is Notisend, whose single-message endpoint `POST /v1/email/messages` requires `from_email` and `from_name` as separate fields and `to` as a string. The configured endpoint was the API base URL (`/v1`), which returns `404`; with the correct URL the generic payload would still be rejected with `400`. The Send Test Email action only reported `failed`, discarding the provider's `errors[].detail`.

## Decision

- `mail_api_endpoint` must be the full POST URL (`https://api.notisend.ru/v1/email/messages`). The Mail tab's endpoint hint states this explicitly.
- `ApiMailTransport` serializes the message into Notisend's JSON contract: `from_email` (the envelope sender address), `from_name` (the sender display name), `to` (comma-separated plain recipient addresses), `subject`, `html`, `text`.
- On a non-2xx response the transport extracts the first `errors[].detail` (truncated to 300 characters) into the `TransportException`.
- The Send Test Email use case logs the failure and returns the reason; the controller exposes it as `message` and the admin toast displays it.

## Consequences

- The transport is Notisend-specific; supporting a different provider needs a new mapping and ADR.
- The endpoint field must contain the full message URL. The reachability probe alone cannot validate the POST path, because it treats any non-401/403 response as reachable.
- Sender-verification and payload errors from the provider are now visible to the admin instead of a generic failure.
- The payload-shape expectation in ADR-0016 is superseded by this record; the rest of ADR-0016 (API transport, token storage, probe) stands.
