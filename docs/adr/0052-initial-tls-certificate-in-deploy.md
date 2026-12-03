# ADR-0052: Initial TLS certificate issuance in the deploy playbook

- **Status:** Accepted
- **Date:** 2026-12-04
- **Source:** First production deploy review — the site served HTTP only and the
  admin login returned 419 because `SESSION_SECURE_COOKIE=true` while no
  certificate existed.
- **Amends:** ADR-0028 (production deployment) — certificate issuance becomes a
  deploy step.

## Context

The nginx image ships the 443 server block commented out;
`devops/docker/nginx/entrypoint.sh` uncomments it only when
`/etc/letsencrypt/live/$DOMAIN/{fullchain.pem,privkey.pem}` exist at container
start. The certbot service runs `certbot renew` only, which does nothing without
a lineage, and the first issuance was a manual runbook step. A host deployed
without that step serves HTTP only, while the production env sets
`SESSION_SECURE_COOKIE=true` and `APP_URL=https://…`: browsers drop the Secure
session and XSRF cookies over plain HTTP, so every POST (including the admin
login) fails CSRF validation with 419.

## Decision

- `deploy.yml` step 10 (production/certbot profile only) issues the initial
  certificate with `certbot certonly --webroot` inside the running certbot
  container, using `DOMAIN` and `LETSENCRYPT_EMAIL` from the profile env file.
- The trigger is the absence of the lineage
  (`/etc/letsencrypt/live/$DOMAIN/fullchain.pem`), not a first-deploy marker:
  the same step recovers a wiped `certbot_certs` volume or a changed `DOMAIN`,
  and is a no-op on later deploys.
- The step runs after the admin bootstrap (step 9), so an ACME failure
  (unpropagated DNS, blocked port 80, rate limit) never prevents the one-time
  admin credentials from being printed. A failure stops the deploy with
  certbot's error and the remediation.
- After issuance the playbook force-updates `portfolio_nginx` when the running
  config has no active `listen 443` line, then waits for convergence: the
  entrypoint only enables the HTTPS block at container start. The same check
  activates HTTPS for a certificate that was issued manually without a restart.
- The `vm-test` profile is unaffected: it uses operator-provided certificates
  and certbot is scaled to zero.
- `DOMAIN` and `LETSENCRYPT_EMAIL` are asserted before any build, so a host
  with placeholder values fails early instead of at the ACME challenge.

## Consequences

- A fresh production host serves HTTPS at the end of its first deploy provided
  DNS and inbound port 80 are ready; otherwise the first deploy fails loudly
  instead of leaving an HTTP-only site whose admin login returns 419.
- The playbook now depends on outbound ACME traffic during a deploy and on a
  public A/AAAA record for `DOMAIN`.
- Certificate renewal still does not reload nginx: `certbot renew` replaces the
  files, but the running containers keep the old certificate until
  `docker service update --force portfolio_nginx` runs. Automating that remains
  an open item.
