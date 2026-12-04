# ADR-0053: SSR page CSS delivery — component stylesheets in the document head

- **Status:** Accepted
- **Date:** 2026-12-04
- **Source:** First production deploy review — every public page flashed
  unstyled content (FOUC) on a cold visit, invisible in local development.
- **Amends:** ADR-0045 (public page performance) — completes the SSR
  enablement decision.

## Context

The Inertia root layout calls `@vite([$jsEntry, 'resources/css/app.css'])`,
which links only the entry's static-import CSS (`app.css`: Tailwind layers
and the public design tokens). Page and component styles live in Vue
`<style scoped>` blocks that Vite code-splits into per-chunk CSS files;
those are requested by Vite's preload helper when the page chunk executes
after hydration.

With SSR on (ADR-0045: SSR is the deployed rendering mode, opt-in
locally), the browser paints the server-rendered markup immediately but
without any component CSS: the header collapses to an unstyled list, the
hero photo renders full-size, and the layout jumps when the stylesheets
land with the page chunk. Local development does not show it because
`make up-localhost` runs without the SSR server, so the page body stays
empty until the same JavaScript has already applied the styles.

## Decision

- `App\Features\Shared\Infra\Assets\PageStylesheets` resolves the current
  Inertia component against `public/build/vite-manifest.json` — the same
  `<name>.vue` / `<dir>/<name>.vue` candidates as `resolvePage` — and
  walks the manifest's static `imports[]` graph for `css[]` files.
- The Vite manifest keeps a tool-specific name (`build.manifest` in
  `vite.config.ts`) instead of the generic `manifest.json`, so it cannot
  be confused with the deploy image-tag manifest
  (`devops/deploy/manifest.yml`). Inertia's base middleware hardcodes
  `build/manifest.json` in its asset-version computation, so
  `HandleInertiaRequests::version()` mirrors the hash for the renamed
  file; the nginx deny rule and the per-page budget plugin follow the
  same name.
- The root layout renders one render-blocking `<link rel="stylesheet">`
  per file after `@vite`, dependencies first and the page chunk's own CSS
  last — the order the runtime preload helper used, so page-level
  overrides of shared component rules keep winning at equal specificity
  (the toolbar search/tag widths and the mobile-only filters toggle
  depend on it). Vite's runtime preload helper skips hrefs already
  present, so nothing is requested twice.
- The resolver returns nothing when the Vite dev server is running (CSS
  arrives through the module graph) or when the manifest is absent or
  unreadable; the page then falls back to the previous behaviour.
- CSS code splitting stays on. `build.cssCodeSplit: false` was rejected:
  it would add every page's and the admin surface's component CSS (~22 KB
  gzipped) to every public page.
- Admin pages get the same treatment; the fix is page-component driven,
  not surface driven.

## Consequences

- The first paint of every SSR page is styled, and the layout no longer
  jumps when the page chunk arrives; CSS stays individually cacheable
  with hashed, immutable URLs and per-page bytes are unchanged.
- The root layout now depends on the client build manifest being present
  at render time (it is, in every build and test stack); a missing
  manifest degrades to the old flash instead of failing.
- A component whose CSS is only reachable through a dynamic `import()`
  still loads its styles after hydration — acceptable for the lazy,
  below-the-fold widgets this affects. Components rendered on the first
  paint must stay in the page's static import graph.
- `tests/e2e/public/ssr-stylesheets.spec.ts` guards the invariant: with
  JavaScript requests blocked, the SSR header must compute
  `display: flex` from component CSS; the page's own CSS must be the last
  stylesheet in the head; and the projects/blog toolbar search and tag
  filter must keep `max-width: none` with the mobile filters toggle
  hidden on desktop.
