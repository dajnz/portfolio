/**
 * The carousel's auto-advance timer. Any interaction (hover, focus, a
 * drag or a manual arrow/dot click) holds the timer; once every hold is
 * released, the carousel waits the idle timeout, advances one slide and
 * then resumes the configured interval. A consumer that cannot deliver
 * the pointer events itself (the click-through project card) holds the
 * timer through the `suspend` flag instead.
 */
import { onBeforeUnmount, onMounted, watch } from 'vue';

export const AUTO_ADVANCE_RESUME_DELAY_MS = 3000;

export interface UseCarouselAutoAdvanceOptions {
    interval_ms: () => number | null;
    suspend: () => boolean;
    prefersReduced: () => boolean;
    onAdvance: () => void;
}

export interface UseCarouselAutoAdvanceApi {
    hold: (reason: string) => void;
    release: (reason: string) => void;
    noteInteraction: () => void;
}

export function useCarouselAutoAdvance(
    options: UseCarouselAutoAdvanceOptions,
): UseCarouselAutoAdvanceApi {
    const holds = new Set<string>();

    let autoAdvanceInterval: ReturnType<typeof setInterval> | null = null;
    let resumeTimer: ReturnType<typeof setTimeout> | null = null;

    function enabled(): boolean {
        const interval = options.interval_ms();

        return interval !== null && interval > 0 && !options.prefersReduced();
    }

    function start(): void {
        stop();

        const interval = options.interval_ms();
        if (
            interval === null ||
            interval <= 0 ||
            options.prefersReduced() ||
            holds.size > 0 ||
            options.suspend()
        ) {
            return;
        }

        autoAdvanceInterval = setInterval(options.onAdvance, interval);
    }

    function stop(): void {
        if (autoAdvanceInterval !== null) {
            clearInterval(autoAdvanceInterval);
            autoAdvanceInterval = null;
        }
    }

    function clearResumeTimer(): void {
        if (resumeTimer !== null) {
            clearTimeout(resumeTimer);
            resumeTimer = null;
        }
    }

    function scheduleResume(): void {
        clearResumeTimer();

        if (!enabled() || holds.size > 0) {
            return;
        }

        resumeTimer = setTimeout(() => {
            resumeTimer = null;

            if (holds.size > 0 || !enabled()) {
                return;
            }

            options.onAdvance();
            start();
        }, AUTO_ADVANCE_RESUME_DELAY_MS);
    }

    function hold(reason: string): void {
        holds.add(reason);
        stop();
        clearResumeTimer();
    }

    function release(reason: string): void {
        holds.delete(reason);

        if (holds.size === 0) {
            scheduleResume();
        }
    }

    function noteInteraction(): void {
        stop();
        clearResumeTimer();

        if (holds.size === 0) {
            scheduleResume();
        }
    }

    watch(options.suspend, (suspended) => {
        if (suspended) {
            hold('external');
        } else {
            release('external');
        }
    });

    onMounted(start);

    onBeforeUnmount(() => {
        stop();
        clearResumeTimer();
    });

    return { hold, release, noteInteraction };
}
