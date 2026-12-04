# ADR-0056: Single admin mail recipient

- **Status:** Accepted
- **Date:** 2026-12-04
- **Source:** user request — a single-admin deployment sends analytics reports and feedback notifications to the same inbox.
- **Supersedes:** the feedback-recipient choice in ADR-0016 and the analytics recipient setting in ADR-0017

## Context

ADR-0016 delivered feedback notifications to `config('mail.from.address')` because no dedicated feedback recipient existed. ADR-0017 kept a separate `analytics_email_recipient` setting for the daily digest. With one admin, both emails address the same person, so the two inputs were redundant and the feedback recipient was unintentionally tied to the sender identity.

## Decision

- New `mail_recipient_address` setting (string, default empty), rendered on the Mail tab below the From Address/From Name row. It receives both feedback notifications and analytics reports.
- `analytics_email_recipient` is removed from `SettingName`, the seeder and the Analytics tab. A data migration copies its value into `mail_recipient_address` and deletes the old row.
- Feedback notifications resolve `mail_recipient_address` through the Shared settings reader and fall back to `mail.from.address` when it is empty; the send is skipped when both are empty.
- The analytics daily digest reads `mail_recipient_address`; it still skips when the recipient is empty or `analytics_email_enabled` is off.
- The Send Test Email action uses the global recipient address; the separate test-email target input is removed. Test Connection sits next to the API endpoint input, and Send Test Email sits next to the Recipient Address input.

## Consequences

- One inbox setting covers both admin notification emails. The Analytics tab keeps only the email-reports toggle, plus a hint pointing to the Mail tab.
- Existing installs keep their analytics recipient through the data migration. Fresh installs start with an empty recipient and must set it to receive reports; feedback notifications keep working through the From Address fallback.
- Test emails go to the same inbox as the notifications, so there is no separate target field to keep in sync.
- Rolling back the migration copies the global recipient back to `analytics_email_recipient` and removes the new row.
- No OpenAPI change is needed: the settings page props expose the settings as a free-form map.
