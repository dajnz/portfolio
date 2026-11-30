import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import ProjectSearchCombobox from '@experience-admin/ProjectSearchCombobox.vue';

const PROJECTS = [
    { id: 1, title: 'Portfolio', slug: 'portfolio' },
    { id: 2, title: 'Shop', slug: 'shop' },
];

function mountCombobox() {
    return mount(ProjectSearchCombobox, {
        props: {
            modelValue: { project_id: null, external_project_name: null },
            projects: PROJECTS,
        },
    });
}

// jsdom's viewport is 768px high — the dropdown placement is relative to it.
function rect(top: number, bottom: number): DOMRect {
    return {
        top,
        bottom,
        left: 0,
        right: 300,
        width: 300,
        height: bottom - top,
        x: 0,
        y: top,
        toJSON: () => ({}),
    } as DOMRect;
}

describe('ProjectSearchCombobox', () => {
    beforeEach(() => {
        setActivePinia(createPinia());
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('opens the dropdown above the field when the space below cannot fit it', async () => {
        const wrapper = mountCombobox();

        vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(rect(700, 740));
        await wrapper.get('[data-testid="project-search-combobox-input"]').trigger('focus');

        expect(wrapper.get('[data-testid="project-search-combobox-dropdown"]').classes()).toContain(
            'bottom-full',
        );
    });

    it('opens the dropdown below the field when there is room', async () => {
        const wrapper = mountCombobox();

        vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(rect(100, 140));
        await wrapper.get('[data-testid="project-search-combobox-input"]').trigger('focus');

        expect(wrapper.get('[data-testid="project-search-combobox-dropdown"]').classes()).toContain(
            'top-full',
        );
    });
});
