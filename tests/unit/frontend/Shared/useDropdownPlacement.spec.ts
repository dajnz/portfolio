import { mount, type VueWrapper } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, ref } from 'vue';

import {
    type DropdownPlacement,
    useDropdownPlacement,
} from '@shared-cross/Composables/useDropdownPlacement';

// jsdom's viewport is 768px high — the placement below is relative to it.
function rect(top: number, bottom: number): DOMRect {
    return {
        top,
        bottom,
        left: 0,
        right: 100,
        width: 100,
        height: bottom - top,
        x: 0,
        y: top,
        toJSON: () => ({}),
    } as DOMRect;
}

let wrapper: VueWrapper | null = null;

function mountPlacement(maxHeight: number) {
    const top = ref(100);
    const bottom = ref(140);
    const isOpen = ref(true);
    const anchor = document.createElement('div');

    anchor.getBoundingClientRect = () => rect(top.value, bottom.value);

    let placement: DropdownPlacement | undefined;

    wrapper = mount(
        defineComponent({
            setup() {
                placement = useDropdownPlacement({
                    anchor: () => anchor,
                    isOpen: () => isOpen.value,
                    maxHeight,
                });

                return () => h('div');
            },
        }),
    );

    return {
        placement: (): DropdownPlacement => placement as DropdownPlacement,
        anchorAt: (anchorTop: number, anchorBottom: number) => {
            top.value = anchorTop;
            bottom.value = anchorBottom;
        },
        setIsOpen: (value: boolean) => {
            isOpen.value = value;
        },
    };
}

afterEach(() => {
    wrapper?.unmount();
    wrapper = null;
});

describe('useDropdownPlacement', () => {
    it('opens below with the full height cap when the space below fits it', () => {
        const { placement } = mountPlacement(280);

        placement().updatePlacement();

        expect(placement().opensUpward.value).toBe(false);
        expect(placement().panelMaxHeight.value).toBe(280);
    });

    it('opens above when the space below cannot fit the height cap', () => {
        const { anchorAt, placement } = mountPlacement(280);

        anchorAt(700, 740);
        placement().updatePlacement();

        expect(placement().opensUpward.value).toBe(true);
        expect(placement().panelMaxHeight.value).toBe(280);
    });

    it('caps the height to the space available on the chosen side', () => {
        const { anchorAt, placement } = mountPlacement(500);

        anchorAt(300, 340);
        placement().updatePlacement();

        expect(placement().opensUpward.value).toBe(false);
        expect(placement().panelMaxHeight.value).toBe(424);
    });

    it('re-measures on a viewport resize while the panel is open', () => {
        const { anchorAt, placement } = mountPlacement(280);

        placement().updatePlacement();
        expect(placement().opensUpward.value).toBe(false);

        anchorAt(700, 740);
        window.dispatchEvent(new Event('resize'));

        expect(placement().opensUpward.value).toBe(true);
    });

    it('ignores a viewport resize while the panel is closed', () => {
        const { anchorAt, placement, setIsOpen } = mountPlacement(280);

        setIsOpen(false);
        anchorAt(700, 740);
        window.dispatchEvent(new Event('resize'));

        expect(placement().opensUpward.value).toBe(false);
    });
});
