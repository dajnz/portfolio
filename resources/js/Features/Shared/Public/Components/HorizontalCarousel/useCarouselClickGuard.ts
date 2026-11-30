/**
 * Native guard for the arrow/dot buttons: the Vue `@click.stop` handlers
 * are unreliable in the built app — clicking "next"/"prev" on a project
 * card navigated to the project detail page instead of changing the slide
 * (the event reached the card's Inertia Link). The guard is a bubble-phase
 * native listener on the carousel root: it fires ONLY when the click was
 * not already stopped at the button (so the slide change runs exactly once
 * — the Vue handler wins when it works), and it stops the event before it
 * reaches any link ancestor. Clicks on the slide content (the card
 * navigation itself) are untouched.
 */
import { onBeforeUnmount, onMounted, type Ref } from 'vue';

export interface UseCarouselClickGuardOptions {
    rootEl: Ref<HTMLElement | null>;
    onPrev: () => void;
    onNext: () => void;
    onDot: (index: number) => void;
    onInteraction: () => void;
}

export function useCarouselClickGuard(options: UseCarouselClickGuardOptions): void {
    const rootEl = options.rootEl;

    function onRootClick(event: MouseEvent): void {
        if (rootEl.value === null) {
            return;
        }

        const target = event.target;
        if (!(target instanceof Element)) {
            return;
        }

        const arrow = target.closest('.carousel__arrow');
        const dot = target.closest('.carousel__dot');

        if (arrow === null && dot === null) {
            return;
        }

        event.stopPropagation();
        options.onInteraction();

        if (arrow !== null) {
            if (arrow.classList.contains('carousel__arrow--prev')) {
                options.onPrev();
            } else {
                options.onNext();
            }
        } else if (dot !== null) {
            const dots = Array.from(rootEl.value.querySelectorAll('.carousel__dot'));
            options.onDot(dots.indexOf(dot));
        }
    }

    onMounted(() => {
        rootEl.value?.addEventListener('click', onRootClick);
    });

    onBeforeUnmount(() => {
        rootEl.value?.removeEventListener('click', onRootClick);
    });
}
