import type { ArticleHeading } from '@blog/Public/Composables/useBlogArticlePage';
import { onBeforeUnmount, onMounted, type Ref, ref, watch } from 'vue';

const READING_LINE_TOLERANCE = 2;
const USER_SCROLL_EVENTS = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;

export interface TocScrollSpy {
    activeId: Ref<string>;
    activate: (id: string) => void;
}

export function useTocScrollSpy(
    headings: () => ArticleHeading[],
    targetSelector: () => string,
): TocScrollSpy {
    const activeId = ref('');
    let locked = false;
    let frame: number | null = null;

    function headingElements(): Element[] {
        if (typeof document === 'undefined' || targetSelector() === '') {
            return [];
        }

        return [...document.querySelectorAll(targetSelector())];
    }

    function readingLine(element: Element): number {
        const margin = Number.parseFloat(getComputedStyle(element).scrollMarginTop);
        const offset = Number.isFinite(margin) ? margin : 0;

        return offset + READING_LINE_TOLERANCE;
    }

    function isAtPageBottom(): boolean {
        const viewportHeight = window.innerHeight;
        const scrollHeight = document.documentElement.scrollHeight;

        if (scrollHeight <= viewportHeight) {
            return false;
        }

        return window.scrollY + viewportHeight >= scrollHeight - 1;
    }

    function computeActive(): void {
        if (locked) {
            return;
        }

        const elements = headingElements();

        if (elements.length === 0) {
            activeId.value = '';

            return;
        }

        if (isAtPageBottom()) {
            activeId.value = elements[elements.length - 1]?.getAttribute('id') ?? '';

            return;
        }

        const first = elements[0];

        if (first === undefined) {
            return;
        }

        const line = readingLine(first);
        let crossedId: string | null = null;

        for (const element of elements) {
            if (element.getBoundingClientRect().top > line) {
                continue;
            }

            const id = element.getAttribute('id');

            if (id !== null) {
                crossedId = id;
            }
        }

        activeId.value = crossedId ?? first.getAttribute('id') ?? '';
    }

    function scheduleUpdate(): void {
        if (typeof window === 'undefined' || frame !== null) {
            return;
        }

        frame = window.requestAnimationFrame(() => {
            frame = null;
            computeActive();
        });
    }

    function unlock(): void {
        locked = false;
    }

    function onWindowScroll(): void {
        if (locked) {
            return;
        }

        scheduleUpdate();
    }

    function activate(id: string): void {
        locked = true;
        activeId.value = id;
    }

    function start(): void {
        window.addEventListener('scroll', onWindowScroll, { passive: true });
        window.addEventListener('resize', scheduleUpdate, { passive: true });

        for (const type of USER_SCROLL_EVENTS) {
            window.addEventListener(type, unlock, { passive: true, capture: true });
        }

        computeActive();
    }

    function stop(): void {
        window.removeEventListener('scroll', onWindowScroll);
        window.removeEventListener('resize', scheduleUpdate);

        for (const type of USER_SCROLL_EVENTS) {
            window.removeEventListener(type, unlock, { capture: true });
        }

        if (frame !== null) {
            window.cancelAnimationFrame(frame);
            frame = null;
        }

        locked = false;
    }

    onMounted(start);
    onBeforeUnmount(stop);

    watch(
        headings,
        (next, previous) => {
            const activeIndex = previous.findIndex((heading) => heading.id === activeId.value);

            locked = false;
            activeId.value = activeIndex === -1 ? '' : (next[activeIndex]?.id ?? '');

            if (activeIndex === -1) {
                scheduleUpdate();
            }
        },
        { flush: 'post' },
    );

    return { activeId, activate };
}
