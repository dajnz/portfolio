/**
 * The carousel's scroll-snap navigation: tracks the active slide from the
 * native scroll position, performs smooth slide moves, and wraps from the
 * last slide to the first (and back) with a fade-through so the rewind is
 * never visible. The composable owns the track element, the active index
 * and the scroll/resize lifecycle; the orchestrator only renders the
 * slides and wires the arrow/keyboard entries.
 */
import { type ComputedRef, computed, onBeforeUnmount, onMounted, type Ref, ref, watch } from 'vue';

export const CAROUSEL_WRAP_FADE_MS = 150;

export interface UseCarouselNavigationOptions {
    trackEl: Ref<HTMLElement | null>;
    items: () => unknown[];
    slides_per_view: () => number;
    prefersReduced: () => boolean;
}

export interface UseCarouselNavigationApi {
    activeIndex: Ref<number>;
    wrapping: Ref<boolean>;
    totalSlides: ComputedRef<number>;
    hasMultipleSlides: ComputedRef<boolean>;
    goTo: (index: number, behavior?: ScrollBehavior) => void;
    prev: () => void;
    next: () => void;
    onKeydown: (event: KeyboardEvent) => void;
}

export function useCarouselNavigation(
    options: UseCarouselNavigationOptions,
): UseCarouselNavigationApi {
    const trackEl = options.trackEl;
    const activeIndex = ref(0);
    const wrapping = ref(false);

    let scrollFrame: number | null = null;
    let wrapTimer: ReturnType<typeof setTimeout> | null = null;
    let wrapPending = false;

    const totalSlides = computed(() => options.items().length);
    const hasMultipleSlides = computed(() => totalSlides.value > 1);

    function gapPixels(): number {
        if (trackEl.value === null) {
            return 0;
        }

        const raw = getComputedStyle(trackEl.value).getPropertyValue('--carousel-gap').trim();

        return raw === '' ? 0 : Number.parseFloat(raw);
    }

    function stepPixels(): number {
        if (trackEl.value === null) {
            return 1;
        }

        return (trackEl.value.clientWidth + gapPixels()) / options.slides_per_view();
    }

    function updateActiveFromScroll(): void {
        if (trackEl.value === null || totalSlides.value === 0) {
            return;
        }

        const next = Math.min(
            totalSlides.value - 1,
            Math.max(0, Math.round(trackEl.value.scrollLeft / stepPixels())),
        );

        activeIndex.value = next;
    }

    function onScroll(): void {
        if (scrollFrame !== null) {
            return;
        }

        scrollFrame = requestAnimationFrame(() => {
            scrollFrame = null;
            updateActiveFromScroll();
        });
    }

    function scrollToSlide(index: number, behavior?: ScrollBehavior): void {
        if (trackEl.value === null) {
            return;
        }

        const target = Math.min(totalSlides.value - 1, Math.max(0, index));

        trackEl.value.scrollTo({
            left: target * stepPixels(),
            behavior: behavior ?? (options.prefersReduced() ? 'auto' : 'smooth'),
        });
    }

    function goTo(index: number, behavior?: ScrollBehavior): void {
        if (wrapPending || totalSlides.value === 0) {
            return;
        }

        scrollToSlide(index, behavior);
        activeIndex.value = Math.min(totalSlides.value - 1, Math.max(0, index));
    }

    function cancelWrap(): void {
        if (wrapTimer !== null) {
            clearTimeout(wrapTimer);
            wrapTimer = null;
        }

        wrapping.value = false;
        wrapPending = false;
    }

    function wrapTo(index: number): void {
        if (wrapPending) {
            return;
        }

        if (options.prefersReduced()) {
            goTo(index, 'instant');
            return;
        }

        wrapPending = true;
        wrapping.value = true;

        wrapTimer = setTimeout(() => {
            wrapTimer = null;
            scrollToSlide(index, 'instant');
            activeIndex.value = index;
            wrapping.value = false;
            wrapPending = false;
        }, CAROUSEL_WRAP_FADE_MS);
    }

    function prev(): void {
        if (wrapPending) {
            return;
        }

        if (activeIndex.value === 0) {
            wrapTo(totalSlides.value - 1);
            return;
        }

        goTo(activeIndex.value - 1);
    }

    function next(): void {
        if (wrapPending) {
            return;
        }

        if (activeIndex.value === totalSlides.value - 1) {
            wrapTo(0);
            return;
        }

        goTo(activeIndex.value + 1);
    }

    function onKeydown(event: KeyboardEvent): void {
        switch (event.key) {
            case 'ArrowLeft':
                event.preventDefault();
                prev();
                break;
            case 'ArrowRight':
                event.preventDefault();
                next();
                break;
            case 'Home':
                event.preventDefault();
                goTo(0);
                break;
            case 'End':
                event.preventDefault();
                goTo(totalSlides.value - 1);
                break;
        }
    }

    function onResize(): void {
        if (trackEl.value !== null) {
            updateActiveFromScroll();
        }
    }

    watch(
        () => options.items().length,
        () => {
            cancelWrap();
            activeIndex.value = 0;
            if (trackEl.value !== null) {
                trackEl.value.scrollLeft = 0;
            }
        },
    );

    onMounted(() => {
        trackEl.value?.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onResize);
    });

    onBeforeUnmount(() => {
        trackEl.value?.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onResize);

        if (scrollFrame !== null) {
            cancelAnimationFrame(scrollFrame);
        }

        cancelWrap();
    });

    return {
        activeIndex,
        wrapping,
        totalSlides,
        hasMultipleSlides,
        goTo,
        prev,
        next,
        onKeydown,
    };
}
