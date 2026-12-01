/**
 * Pointer swipe detection for the lightbox stage. A horizontal drag past
 * the threshold steps one image; actual-size mode owns the pointer for
 * panning, so swipes are ignored while the image is zoomed.
 */
export interface UseLightboxSwipeOptions {
    is_actual_size: () => boolean;
    on_prev: () => void;
    on_next: () => void;
}

export interface UseLightboxSwipeApi {
    onPointerDown: (event: PointerEvent) => void;
    onPointerUp: (event: PointerEvent) => void;
}

const SWIPE_THRESHOLD_PX = 30;

export function useLightboxSwipe(options: UseLightboxSwipeOptions): UseLightboxSwipeApi {
    let pointerStartX = 0;
    let pointerStartY = 0;

    function onPointerDown(event: PointerEvent): void {
        pointerStartX = event.clientX;
        pointerStartY = event.clientY;
    }

    function onPointerUp(event: PointerEvent): void {
        if (options.is_actual_size()) {
            return;
        }

        const dx = event.clientX - pointerStartX;
        const dy = event.clientY - pointerStartY;

        if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > SWIPE_THRESHOLD_PX) {
            if (dx < 0) {
                options.on_next();
            } else {
                options.on_prev();
            }
        }
    }

    return { onPointerDown, onPointerUp };
}
