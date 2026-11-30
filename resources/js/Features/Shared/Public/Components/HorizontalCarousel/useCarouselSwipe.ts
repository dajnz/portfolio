/**
 * Pointer swipe detection for the carousel: horizontal drags past the
 * distance threshold and fast flicks step one slide in the drag direction.
 * Swipes stay bounded at the ends (unlike the arrow/keyboard wrap), and a
 * swipe holds the auto-advance timer until the pointer is released.
 */
export interface UseCarouselSwipeOptions {
    onStep: (direction: -1 | 1) => void;
    onHold: () => void;
    onRelease: () => void;
}

export interface UseCarouselSwipeApi {
    onPointerDown: (event: PointerEvent) => void;
    onPointerUp: (event: PointerEvent) => void;
    onPointerCancel: () => void;
}

const SWIPE_THRESHOLD_PX = 30;
const FLICK_THRESHOLD_PX = 8;
const FLICK_MAX_DURATION_MS = 300;

export function useCarouselSwipe(options: UseCarouselSwipeOptions): UseCarouselSwipeApi {
    let pointerStartX = 0;
    let pointerStartY = 0;
    let pointerStartTime = 0;

    function onPointerDown(event: PointerEvent): void {
        pointerStartX = event.clientX;
        pointerStartY = event.clientY;
        pointerStartTime = performance.now();
        options.onHold();
    }

    function onPointerUp(event: PointerEvent): void {
        const dx = event.clientX - pointerStartX;
        const dy = event.clientY - pointerStartY;
        const duration = performance.now() - pointerStartTime;

        // Horizontal drag beyond the threshold, or a fast flick gesture.
        if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > SWIPE_THRESHOLD_PX) {
            step(dx);
        } else if (duration < FLICK_MAX_DURATION_MS && Math.abs(dx) > FLICK_THRESHOLD_PX) {
            step(dx);
        }

        options.onRelease();
    }

    function onPointerCancel(): void {
        options.onRelease();
    }

    function step(dx: number): void {
        if (dx < 0) {
            options.onStep(1);
            return;
        }

        options.onStep(-1);
    }

    return { onPointerDown, onPointerUp, onPointerCancel };
}
