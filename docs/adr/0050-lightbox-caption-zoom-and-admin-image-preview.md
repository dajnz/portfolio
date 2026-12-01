# ADR-0050: Lightbox caption density, actual-size viewing and admin screenshot preview

- **Status:** Accepted
- **Date:** 2026-12-01
- **Source:** public project lightbox review — wrapping captions shifted the image area while switching screenshots, the thumbnail strip used the platform scrollbar, tall screenshots were downscaled with no way to inspect the stored pixels, and the admin project form had no way to open an uploaded screenshot.
- **Supersedes:** amends the lightbox bullets of ADR-0049 and the project-detail caption bullet of ADR-0031 (ADR-0025 history).

## Context

The project detail gallery opens `ProjectLightbox` with a caption that rendered the title and description as separate wrapping blocks inside a 560 px column. A two-line description made the stage shorter than a one-line description, so every screenshot switch moved the image. The caption also truncated long text nowhere in particular: it wrapped until it ran out of width.

The thumbnail strip is horizontally scrollable. On desktop it rendered the browser's default scrollbar, which is wide, light and visually foreign on the always-dark lightbox surface; on small screens it consumed a row of vertical space that the image needed.

The stage capped every image at `max-width: 100%; max-height: 100%`. That shows the whole image but downscales portrait or high-resolution screenshots, so text and UI details were unreadable. Uploads are normalized to `image_max_dimension` (2048 px by default), so the stored master is the best available source.

The admin project form uploads and replaces screenshots but never showed one larger than the 64×40 row thumbnail or the dropzone preview.

## Decision

- **The caption uses two fixed lines on screens at or above 768 px.** The title sits above the description; each is a single non-wrapping line (`white-space: nowrap`, `text-overflow: ellipsis`) in a fixed 1.75 rem line box. The title is capped at `min(25vw, 480px)` and the description at `min(33vw, 720px)`; the caption is capped at `min(80vw, 1100px)` and keeps a fixed two-line height. The full strings stay in the DOM and in native `title` attributes, so truncation is visual only.
- **Small screens keep only the title.** Below 768 px the thumbnail strip and description are hidden; the title clamps to two lines inside a fixed two-line-height box (`calc(2em * var(--line-height-tight))`). Close, previous/next and the zoom control remain visible — "title and arrows only" applies to the content, not the controls required to dismiss or inspect the image.
- **Fit is the default; actual size is a toggle.** The lightbox opens fitted as before. A top-left toggle is rendered only when the loaded image's natural dimensions exceed the stage. Actual-size mode renders the image at its natural size inside a scrollable viewport, never upscales, and scrolls from the top-left. The hard-coded 1280×720 image attributes are removed so a 1024 px source is not stretched to 1280 px. The viewport contains scroll chaining (`overscroll-behavior: contain`) and the page behind is scroll-locked with scrollbar-width compensation. Horizontal swipe navigation is disabled in actual-size mode so the drag pans the image; arrows and keyboard navigation still work. Switching images resets the scroll position and falls back to fit when the next image fits the stage.
- **One thin dark scrollbar treatment.** The actual-size viewport and the thumbnail strip share a 6 px, semi-transparent white scrollbar with a transparent track and hidden buttons. Firefox receives the standard `scrollbar-width`/`scrollbar-color` pair behind an `@supports (-moz-appearance: none)` guard; Chromium/Safari use `::-webkit-scrollbar`. The lightbox is always dark, so the scrollbar has one tone rather than a light/dark pair.
- **The admin preview reuses the public lightbox.** `ProjectMediaSection` opens `ProjectLightbox` with a single image built from the row (`/assets/{path}`, localized title, empty description). A collapsed row gets an eye icon button in its actions cluster and an expanded row gets a Preview button inside the existing `DropzoneUpload` slot. No admin-only viewer and no new API. The caption carries a top gap whenever the thumbnail strip is not rendered (single-image lightbox, including the admin preview, and all mobile widths), so the image and title do not touch in either fit or actual-size mode.
- **The admin preview is the stored master.** Like the public lightbox it renders the full-size object (ADR-0047), not the card thumbnail pair.

## Consequences

- Switching screenshots no longer changes the caption height on any viewport; the stage keeps its size.
- Mobile users lose the description and thumbnail navigation but keep swipe, arrows and the title; desktop users can read one line of each and hover for the full text.
- Inspecting native pixels requires entering actual-size mode and scrolling; the fit view remains the overview. The stored master is capped at the configured `image_max_dimension` (2048 px by default), so pre-upload originals larger than that remain unavailable.
- The thumbnail strip is now discoverable through its thin scrollbar rather than the platform bar; the strip height no longer changes the stage layout when it overflows.
- The admin project form imports the Projects public lightbox component. This surface coupling is accepted because the component already provides the required single-image behavior; a dedicated admin viewer would duplicate the zoom, focus and dismissal logic.
- The always-dark scrollbar is intentional and does not follow the admin or public page theme.
