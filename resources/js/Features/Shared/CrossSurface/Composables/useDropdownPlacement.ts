/**
 * Placement for anchor-attached admin dropdown panels: a panel opens above
 * its anchor when the space below cannot fit its height cap, and its height
 * is capped to the chosen side — so the panel never runs past the viewport
 * edge of a trigger near the bottom (or top) of the screen.
 */
import { onBeforeUnmount, onMounted, type Ref, ref } from 'vue';

const DEFAULT_GAP = 4;

export interface DropdownPlacementOptions {
    /** The element the panel is anchored to. */
    anchor: () => HTMLElement | null;
    /** Whether the panel is rendered — viewport changes only apply then. */
    isOpen: () => boolean;
    /** The panel's preferred height cap in px. */
    maxHeight: number;
    /** The distance between the anchor and the panel in px. */
    gap?: number;
}

export interface DropdownPlacement {
    opensUpward: Ref<boolean>;
    panelMaxHeight: Ref<number>;
    /** Re-measures the anchor — call whenever the panel opens. */
    updatePlacement: () => void;
}

export function useDropdownPlacement(options: DropdownPlacementOptions): DropdownPlacement {
    const opensUpward = ref(false);
    const panelMaxHeight = ref(options.maxHeight);
    const gap = options.gap ?? DEFAULT_GAP;

    function updatePlacement(): void {
        const rect = options.anchor()?.getBoundingClientRect();

        if (rect === undefined) {
            return;
        }

        const spaceBelow = window.innerHeight - rect.bottom - gap;
        const spaceAbove = rect.top - gap;
        const openUpward = spaceBelow < options.maxHeight && spaceAbove > spaceBelow;

        opensUpward.value = openUpward;
        panelMaxHeight.value = Math.max(
            0,
            Math.min(options.maxHeight, openUpward ? spaceAbove : spaceBelow),
        );
    }

    function onViewportChange(): void {
        if (options.isOpen()) {
            updatePlacement();
        }
    }

    onMounted(() => {
        window.addEventListener('resize', onViewportChange);
        window.addEventListener('scroll', onViewportChange, true);
    });

    onBeforeUnmount(() => {
        window.removeEventListener('resize', onViewportChange);
        window.removeEventListener('scroll', onViewportChange, true);
    });

    return { opensUpward, panelMaxHeight, updatePlacement };
}
