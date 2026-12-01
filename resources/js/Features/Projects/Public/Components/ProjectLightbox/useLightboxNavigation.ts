/**
 * The lightbox's image navigation: tracks the active screenshot, the
 * slide direction and the wrap from the last image to the first (and
 * back). The orchestrator only renders the current state and wires the
 * arrow, keyboard and thumbnail entries.
 */
import { type ComputedRef, computed, type Ref, ref } from 'vue';

import type { DetailScreenshotView } from '../../Composables/useProjectDetailPage';

export type LightboxSlideDirection = 'forward' | 'backward';

export interface UseLightboxNavigationOptions {
    images: () => DetailScreenshotView[];
    start_index: () => number;
    onNavigate: (index: number) => void;
}

export interface UseLightboxNavigationApi {
    activeIndex: Ref<number>;
    current: ComputedRef<DetailScreenshotView | null>;
    total: ComputedRef<number>;
    direction: Ref<LightboxSlideDirection>;
    goTo: (index: number) => void;
    prev: () => void;
    next: () => void;
    resetTo: (index: number) => void;
}

export function useLightboxNavigation(
    options: UseLightboxNavigationOptions,
): UseLightboxNavigationApi {
    const activeIndex = ref(options.start_index());
    const direction = ref<LightboxSlideDirection>('forward');

    const total = computed(() => options.images().length);
    const current = computed(() => options.images()[activeIndex.value] ?? null);

    function clamp(index: number): number {
        return Math.min(Math.max(0, total.value - 1), Math.max(0, index));
    }

    function resetTo(index: number): void {
        activeIndex.value = clamp(index);
    }

    function setIndex(index: number, nextDirection?: LightboxSlideDirection): void {
        direction.value = nextDirection ?? (index > activeIndex.value ? 'forward' : 'backward');
        activeIndex.value = index;
        options.onNavigate(index);
    }

    function goTo(index: number): void {
        const target = clamp(index);

        if (target !== activeIndex.value) {
            setIndex(target);
        }
    }

    function prev(): void {
        if (total.value < 2) {
            return;
        }

        setIndex(activeIndex.value === 0 ? total.value - 1 : activeIndex.value - 1, 'backward');
    }

    function next(): void {
        if (total.value < 2) {
            return;
        }

        setIndex(activeIndex.value === total.value - 1 ? 0 : activeIndex.value + 1, 'forward');
    }

    return { activeIndex, current, total, direction, goTo, prev, next, resetTo };
}
