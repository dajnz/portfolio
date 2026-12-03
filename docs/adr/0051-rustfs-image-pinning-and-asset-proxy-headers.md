# ADR-0051: RustFS image pinning & asset-proxy forwarding headers

- **Status:** Accepted
- **Date:** 2026-12-03
- **Source:** test-VM disaster-recovery acceptance — restored images were intact in RustFS but every `/assets/` request returned HTTP 400.
- **Amends:** ADR-0027 (the `/assets/` proxy) and ADR-0041 (RustFS provisioning).

## Context

Nginx serves uploaded media same-origin through `/assets/`, proxying to the `portfolio` bucket on `rustfs:9000`. The proxy forwarded `X-Real-IP` but not `X-Forwarded-For`.

RustFS 1.0.7 rejects a request that carries `X-Real-IP` without a valid `X-Forwarded-For` chain: the response is an empty HTTP 400. Older RustFS builds (the dev stack still ran `1.0.0-beta.12`) accepted the same request. Because both compose files referenced the unpinned `rustfs/rustfs` image, the dev machine and a freshly deployed VM ran different server versions. A disaster-recovery restore had in fact copied all 411 assets with correct bytes; only their serving path failed.

## Decision

- **The `/assets/` proxy forwards a valid IP chain.** Both the HTTP and HTTPS (entrypoint-enabled) blocks set `X-Forwarded-For $proxy_add_x_forwarded_for` in addition to `X-Real-IP $remote_addr`.
- **The RustFS server image is pinned** to `rustfs/rustfs:1.0.7` in `docker-compose.yml` and `docker-compose.prod.yml`, matching the pinning policy already used for the `rc` provisioning client in ADR-0041. Upgrades are explicit version bumps.
- **No backup/restore change is required**; the asset mirror and manifest were correct, so this incident is not a disaster-recovery defect.

## Consequences

- A fresh deployment no longer silently pulls a newer RustFS, and dev and production run the same server version.
- RustFS upgrades require changing the tag and re-validating the asset proxy (an `/assets/` request must return 200, not 400).
- Dev volumes created by older RustFS versions upgrade in place on the first restart with 1.0.7.
- The proxy header set is part of the serving contract: dropping `X-Forwarded-For` breaks asset delivery on RustFS 1.0.7.
