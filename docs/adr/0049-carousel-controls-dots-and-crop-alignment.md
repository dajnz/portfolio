# ADR-0049: Carousel controls, dot overflow and screenshot crop alignment

- **Status:** Accepted; lightbox bullets amended by ADR-0050
- **Date:** 2026-11-30
- **Source:** public carousel review — project cards with large galleries widened the projects grid, gallery dots compressed into slivers, hover arrows were unreachable over the click-through card image, portrait screenshots lost their top edge, disabled end arrows read as broken, the wrap between the first and last image read as a jump, and the card autoplay kept advancing under the pointer.
- **Supersedes:** amends the carousel bullet of ADR-0031 (and the `HorizontalCarousel`, `ProjectCardCarousel`, `ScreenshotsGallery` and lightbox rules it governs).

## Context

ADR-0031 gave cards compact dot indicators and kept navigation disabled at both ends. Both decisions scaled badly. A project card with a 23-screenshot gallery renders a 383 px dot row, and the grid's `1fr` columns honour that min-content width: `/projects` resolved to `432 px / 330 px / 187 px` columns instead of three equal ~312 px columns. The dots are the largest contributor, but any card content with a wider min-content (tag rows, action buttons) can skew the columns. The gallery dots have no overflow handling, so a large gallery compresses 12 px dots to slivers (measured: 60 dots → 7.7 px, 120 dots → 0 px) rather than overflowing. The card carousel is `pointer-events: none` so clicks fall through to the stretched card link, which also means the carousel itself never matches `:hover`; its hover arrows only appeared when the pointer sat directly over a button. Finally, the 16:9 frames crop screenshots with `object-position: 50% 50%`, hiding the top of portrait captures, and disabled end arrows made the controls feel broken rather than finite. The instant wrap read as an unrelated image swap, and the card autoplay never actually paused on hover (the click-through layer never receives the pointer) and resumed immediately after a drag or arrow press.

## Decision

- **Card carousels have no dot indicators.** Dots are a detail-gallery control only (`show_dots` stays opt-in and the card no longer passes it). The unused `compact_dots` modifier is removed.
- **The projects grid uses `minmax(0, 1fr)` tracks** (1/2/3 columns), so a card's min-content never widens its column; the card content wraps or shrinks inside the equal track instead.
- **Gallery dots scroll instead of compressing.** Fixed-size 12 px dots never shrink; the strip is horizontally scrollable with a hidden scrollbar and `justify-content: safe center`, and the active dot is scrolled into view on every slide change (instant under reduced motion).
- **Hover arrows follow the image, not themselves.** With a hover-capable pointer the arrows are hidden by default and revealed while the carousel viewport is hovered or any part of the carousel has focus. On touch devices (`hover: none`) the arrows stay visible, preserving navigation where hover does not exist. The detail gallery adopts the same hover behaviour. Project cards reveal the arrows from the card root (`.project-card:hover` / `:focus-within`) because the click-through carousel layer cannot detect the pointer itself.
- **Navigation wraps with a fade-through.** Arrow buttons, keyboard arrows and the auto-advance wrap from the last slide to the first and back; `Home`/`End` keep their absolute jumps. The track fades out (`--transition-fast`), repositions instantly (`behavior: 'instant'`) and fades back in, so the previous image disappears and the next appears without a 1.5 s rewind (measured on a 23-slide gallery). Reduced motion keeps the instant reposition without the fade. Ordinary slide moves stay smooth. Swipes stay bounded at the ends; true seamless drag looping would require cloned slides and is not worth the duplicated DOM, inert-clone and scroll-normalisation cost.
- **Auto-advance is interaction-aware and card-only.** Only the project-card carousel autoplays (5 s); the detail gallery stays manual. Any interaction — hover, focus, drag/swipe, arrow/dot click — stops the timer; after 3 s without interaction it advances one slide and resumes the 5 s cadence. Because the card carousel layer is click-through, the card root reports hover/focus to the carousel via `suspend_auto_advance`; the gallery and other normal-flow consumers hold on their own root events.
- **No disabled arrows.** Multi-slide carousels and the lightbox never render a disabled end arrow; a single-image lightbox hides both arrows (the carousel already renders none for one item). The lightbox wraps with the transition direction following the pressed button rather than the index delta.
- **Screenshot frames crop from the top.** Card carousel images, gallery slides and the landing featured cover use `object-position: top`: the source top edge aligns with the frame top and only the bottom is cropped. This keeps the same screenshot framed consistently across the index, landing and detail surfaces.

## Consequences

- The projects grid columns no longer depend on gallery size or any card's min-content; every card keeps its equal share of the row.
- A gallery with more images than fit keeps one readable dot per image and scrolls the strip; the active dot stays centred.
- Swipe/drag remains finite while arrows, keyboard and auto-advance loop — the two input styles intentionally differ.
- Cards lose positional dot indicators; the arrows and auto-advance remain their navigation.
- Wrapping is a fade-through rather than a continuous scroll; a seamless cloned-slide loop remains a non-goal.
- Auto-advance stops while the card is hovered or focused; 3 s after the interaction ends it advances once and then continues at the 5 s cadence. The detail gallery never advances on its own.
- Tests that asserted disabled end states are replaced by wrap assertions.
- The public visuals diverge from the local mockups, which still show card dots and always-visible gallery arrows; the ADR is authoritative.
