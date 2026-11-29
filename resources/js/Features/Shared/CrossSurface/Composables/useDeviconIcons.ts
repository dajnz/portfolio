import type { IconifyJSON } from '@iconify/types';
import { addCollection } from '@iconify/vue';
import { type Ref, ref } from 'vue';

// Offline registration of the icon sets shared by every surface that
// renders skill glyphs: no runtime calls to the Iconify API — the CSP
// `connect-src 'self'` policy would block the fallback fetches the
// Iconify runtime attempts for unregistered names. devicon plus the
// hand-fed colored subset (resources/icons/custom-color) ship through one
// lazy dynamic import (idempotent — a single shared registry, unlike the
// per-feature public iconRegistration modules that also bundle their
// extra packs). The colored subset stays out of the app entry chunk
// (iconRegistry.ts); this is the shared load that brings it in on
// surfaces that can actually render colored skill icons. The `iconsReady`
// ref lets consumers render their `<Icon>` elements only after
// registration — a non-reactive storage would leave them empty until an
// unrelated re-render (and the first paint would trigger remote fetch
// attempts).

let registered = false;
const iconsReady = ref(false);

export function useDeviconIconsReady(): Ref<boolean> {
    return iconsReady;
}

export function ensureDeviconIcons(): void {
    if (registered || typeof window === 'undefined') {
        return;
    }

    registered = true;

    void Promise.all([
        import('@/iconSubsets/devicon.json'),
        import('@/iconSubsets/custom-color.json'),
    ])
        .then(([devicon, customColor]) => {
            addCollection((devicon as { default: IconifyJSON }).default);
            addCollection((customColor as { default: IconifyJSON }).default);
            iconsReady.value = true;
        })
        .catch(() => {
            // Iconify falls back to its runtime fetch on an unregistered
            // name; the icons stay empty until a later registration.
            registered = false;
        });
}
