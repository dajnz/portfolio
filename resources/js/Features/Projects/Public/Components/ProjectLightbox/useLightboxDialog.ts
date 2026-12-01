/**
 * The lightbox dialog lifecycle: captures and restores focus, traps Tab
 * inside the panel, locks the page scroll while open and routes the
 * keyboard shortcuts (Escape, arrows, Home/End) globally while open, so
 * navigation keeps working even when focus has moved outside the panel.
 */
import { type ComponentPublicInstance, nextTick, onBeforeUnmount, ref, watch } from 'vue';

export interface UseLightboxDialogOptions {
    model_value: () => boolean;
    return_focus_el: () => HTMLElement | null;
    on_open: () => void;
    on_close: () => void;
    on_prev: () => void;
    on_next: () => void;
    on_first: () => void;
    on_last: () => void;
}

export interface UseLightboxDialogApi {
    setPanelEl: (element: Element | ComponentPublicInstance | null) => void;
    onKeydown: (event: KeyboardEvent) => void;
}

const FOCUSABLE_SELECTOR = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
].join(', ');

export function useLightboxDialog(options: UseLightboxDialogOptions): UseLightboxDialogApi {
    const panelEl = ref<HTMLElement | null>(null);

    let triggerElement: HTMLElement | null = null;
    let keyboardListening = false;
    let pageScrollLocked = false;
    let previousHtmlOverflow = '';
    let previousHtmlPaddingRight = '';

    function getFocusableElements(): HTMLElement[] {
        if (panelEl.value === null) {
            return [];
        }

        return Array.from(panelEl.value.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
    }

    function setPanelEl(element: Element | ComponentPublicInstance | null): void {
        panelEl.value = element instanceof HTMLElement ? element : null;
    }

    function focusFirstFocusable(): void {
        const [first] = getFocusableElements();
        first?.focus();
    }

    function trapFocus(event: KeyboardEvent): void {
        const focusables = getFocusableElements();

        if (focusables.length === 0) {
            event.preventDefault();
            return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;

        if (event.shiftKey && (active === first || !panelEl.value?.contains(active))) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && (active === last || !panelEl.value?.contains(active))) {
            event.preventDefault();
            first.focus();
        }
    }

    function onKeydown(event: KeyboardEvent): void {
        switch (event.key) {
            case 'Escape':
                event.preventDefault();
                options.on_close();
                break;
            case 'ArrowLeft':
                event.preventDefault();
                options.on_prev();
                break;
            case 'ArrowRight':
                event.preventDefault();
                options.on_next();
                break;
            case 'Home':
                event.preventDefault();
                options.on_first();
                break;
            case 'End':
                event.preventDefault();
                options.on_last();
                break;
            case 'Tab':
                trapFocus(event);
                break;
        }
    }

    function startKeyboardListener(): void {
        if (keyboardListening || typeof window === 'undefined') {
            return;
        }

        window.addEventListener('keydown', onKeydown);
        keyboardListening = true;
    }

    function stopKeyboardListener(): void {
        if (!keyboardListening || typeof window === 'undefined') {
            return;
        }

        window.removeEventListener('keydown', onKeydown);
        keyboardListening = false;
    }

    function lockPageScroll(): void {
        if (pageScrollLocked || typeof document === 'undefined') {
            return;
        }

        const root = document.documentElement;
        previousHtmlOverflow = root.style.overflow;
        previousHtmlPaddingRight = root.style.paddingRight;
        const scrollbarWidth = window.innerWidth - root.clientWidth;

        if (scrollbarWidth > 0) {
            root.style.paddingRight = `${scrollbarWidth}px`;
        }

        root.style.overflow = 'hidden';
        pageScrollLocked = true;
    }

    function unlockPageScroll(): void {
        if (!pageScrollLocked || typeof document === 'undefined') {
            return;
        }

        const root = document.documentElement;
        root.style.overflow = previousHtmlOverflow;
        root.style.paddingRight = previousHtmlPaddingRight;
        pageScrollLocked = false;
    }

    function captureTrigger(): void {
        const returnFocusEl = options.return_focus_el();

        if (returnFocusEl instanceof HTMLElement) {
            triggerElement = returnFocusEl;
            return;
        }

        const active = document.activeElement;
        triggerElement = active instanceof HTMLElement ? active : null;
    }

    function restoreTriggerFocus(): void {
        if (triggerElement instanceof HTMLElement) {
            triggerElement.focus();
        }
    }

    watch(
        () => options.model_value(),
        (open) => {
            if (typeof document === 'undefined') {
                return;
            }

            if (open) {
                captureTrigger();
                options.on_open();
                lockPageScroll();
                startKeyboardListener();

                nextTick(() => focusFirstFocusable());
            } else {
                stopKeyboardListener();
                unlockPageScroll();
                restoreTriggerFocus();
            }
        },
        { immediate: true },
    );

    onBeforeUnmount(() => {
        stopKeyboardListener();
        unlockPageScroll();

        if (options.model_value()) {
            restoreTriggerFocus();
        }
    });

    return { setPanelEl, onKeydown };
}
