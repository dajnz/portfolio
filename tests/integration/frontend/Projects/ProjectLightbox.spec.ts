import { enableAutoUnmount, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';

import ProjectLightbox from '@projects/Public/Components/ProjectLightbox/ProjectLightbox.vue';

enableAutoUnmount(afterEach);

const IMAGES = [
    {
        id: 1,
        image_url: '/assets/projects/ledger-1.png',
        alt_text: 'Ledger dashboard',
        title: 'Dashboard',
        description: 'Invoice queue at a glance.',
    },
    {
        id: 2,
        image_url: '/assets/projects/ledger-2.png',
        alt_text: 'Approval workflow',
        title: 'Approval Workflow',
        description: 'Multi-stage approval with audit trail.',
    },
    {
        id: 3,
        image_url: '/assets/projects/ledger-3.png',
        alt_text: 'Payments sync',
        title: 'Payments Sync',
        description: 'Reconciliation with the accounting system.',
    },
];

function mountLightbox(props: Record<string, unknown> = {}) {
    return mount(ProjectLightbox, {
        props: {
            modelValue: true,
            images: IMAGES,
            ...props,
        } as unknown as InstanceType<typeof ProjectLightbox>['$props'],
        attachTo: document.body,
        global: { stubs: { Teleport: true } },
    });
}

describe('ProjectLightbox', () => {
    beforeEach(() => {
        setActivePinia(createPinia());
        document.body.innerHTML = '';
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('renders the current image, caption and thumbnails with view labels', () => {
        const wrapper = mountLightbox();

        expect(wrapper.get('[data-testid="project-lightbox-image"]').attributes('src')).toBe(
            '/assets/projects/ledger-1.png',
        );
        expect(wrapper.get('[data-testid="project-lightbox-caption"] h3').text()).toBe(
            'Dashboard',
        );
        expect(wrapper.get('[data-testid="project-lightbox-caption"] p').text()).toBe(
            'Invoice queue at a glance.',
        );
        expect(wrapper.get('[data-testid="project-lightbox-thumb-0"]').attributes('aria-label')).toBe(
            'View image 1: Dashboard',
        );
        expect(wrapper.get('[data-testid="project-lightbox-thumb-0"]').attributes('aria-current')).toBe(
            'true',
        );
        expect(wrapper.findAll('[data-testid^="project-lightbox-thumb-"]')).toHaveLength(3);
    });

    it('hides the prev/next arrows for a single image', () => {
        const wrapper = mountLightbox({ images: [IMAGES[0]] });

        expect(wrapper.find('[data-testid="project-lightbox-prev"]').exists()).toBe(false);
        expect(wrapper.find('[data-testid="project-lightbox-next"]').exists()).toBe(false);
    });

    it('wraps prev from the first image and next from the last', async () => {
        const wrapper = mountLightbox();

        await wrapper.get('[data-testid="project-lightbox-prev"]').trigger('click');
        expect(wrapper.get('[data-testid="project-lightbox-image"]').attributes('src')).toBe(
            '/assets/projects/ledger-3.png',
        );

        await wrapper.get('[data-testid="project-lightbox-next"]').trigger('click');
        expect(wrapper.get('[data-testid="project-lightbox-image"]').attributes('src')).toBe(
            '/assets/projects/ledger-1.png',
        );

        expect(wrapper.emitted('navigate')).toEqual([[2], [0]]);
    });

    it('navigates with the keyboard: arrows, Home and End', async () => {
        const wrapper = mountLightbox();
        const panel = wrapper.get('[data-testid="project-lightbox"]');

        await panel.trigger('keydown', { key: 'ArrowRight' });
        await panel.trigger('keydown', { key: 'ArrowLeft' });
        await panel.trigger('keydown', { key: 'End' });
        await panel.trigger('keydown', { key: 'Home' });

        expect(wrapper.emitted('navigate')).toEqual([[1], [0], [2], [0]]);
    });

    it('jumps to the image on a thumbnail click', async () => {
        const wrapper = mountLightbox();

        await wrapper.get('[data-testid="project-lightbox-thumb-2"]').trigger('click');

        expect(wrapper.emitted('navigate')).toEqual([[2]]);
        expect(wrapper.get('[data-testid="project-lightbox-caption"] h3').text()).toBe(
            'Payments Sync',
        );
    });

    it('closes on Escape and the close button', async () => {
        const wrapper = mountLightbox();

        await wrapper.get('[data-testid="project-lightbox"]').trigger('keydown', { key: 'Escape' });
        expect(wrapper.emitted('update:modelValue')).toEqual([[false]]);

        const reopened = mountLightbox();
        await reopened.get('[data-testid="project-lightbox-close"]').trigger('click');
        expect(reopened.emitted('update:modelValue')).toEqual([[false]]);
    });

    it('shows the skeleton while the image loads and the broken placeholder on error', async () => {
        const wrapper = mountLightbox();

        expect(wrapper.find('.skeleton--rectangle').exists()).toBe(true);

        await wrapper.get('[data-testid="project-lightbox-image"]').trigger('load');
        expect(wrapper.find('.skeleton--rectangle').exists()).toBe(false);

        await wrapper.get('[data-testid="project-lightbox-image"]').trigger('error');
        expect(wrapper.get('[data-testid="project-lightbox-broken"]').text()).toBe(
            'Ledger dashboard',
        );
    });

    it('renders the title and description on stacked caption lines with full-text title attributes', () => {
        const wrapper = mountLightbox();
        const caption = wrapper.get('[data-testid="project-lightbox-caption"]');

        expect(caption.get('h3').attributes('title')).toBe('Dashboard');
        expect(caption.get('p').attributes('title')).toBe('Invoice queue at a glance.');
        expect(caption.element.children[0]?.tagName).toBe('H3');
        expect(caption.element.children[1]?.tagName).toBe('P');
        expect(caption.element.children).toHaveLength(2);
    });

    it('toggles the actual-size viewport when the image is larger than the stage', async () => {
        const wrapper = mountLightbox();
        const image = wrapper.get('[data-testid="project-lightbox-image"]');

        Object.defineProperty(image.element, 'naturalWidth', { value: 2400, configurable: true });
        Object.defineProperty(image.element, 'naturalHeight', { value: 1600, configurable: true });
        await image.trigger('load');

        const zoom = wrapper.get('[data-testid="project-lightbox-zoom"]');
        expect(zoom.attributes('aria-pressed')).toBe('false');
        expect(zoom.attributes('aria-label')).toBe('Actual size');

        await zoom.trigger('click');
        expect(wrapper.get('.lightbox__viewport').classes()).toContain(
            'lightbox__viewport--actual-size',
        );
        expect(wrapper.get('[data-testid="project-lightbox-zoom"]').attributes('aria-pressed')).toBe(
            'true',
        );
        expect(wrapper.get('[data-testid="project-lightbox-zoom"]').attributes('aria-label')).toBe(
            'Fit to screen',
        );

        await wrapper.get('[data-testid="project-lightbox-zoom"]').trigger('click');
        expect(wrapper.get('.lightbox__viewport').classes()).not.toContain(
            'lightbox__viewport--actual-size',
        );
    });

    it('keeps keyboard navigation and Escape working after entering actual-size mode', async () => {
        const wrapper = mountLightbox();
        const image = wrapper.get('[data-testid="project-lightbox-image"]');

        Object.defineProperty(image.element, 'naturalWidth', { value: 2400, configurable: true });
        Object.defineProperty(image.element, 'naturalHeight', { value: 1600, configurable: true });
        await image.trigger('load');
        await wrapper.get('[data-testid="project-lightbox-zoom"]').trigger('click');

        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
        await nextTick();
        expect(wrapper.emitted('navigate')).toEqual([[1]]);
        expect(wrapper.find('[data-testid="project-lightbox-zoom"]').exists()).toBe(true);

        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
        await nextTick();
        expect(wrapper.emitted('navigate')).toEqual([[1], [2]]);

        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
        await nextTick();
        expect(wrapper.emitted('update:modelValue')).toEqual([[false]]);
    });

    it('traps the focus: Tab on the last element wraps to the close button', async () => {
        const wrapper = mountLightbox();

        const close = wrapper.get('[data-testid="project-lightbox-close"]').element as HTMLButtonElement;
        close.focus();

        await wrapper.get('[data-testid="project-lightbox"]').trigger('keydown', { key: 'Tab', shiftKey: false });

        expect(document.activeElement).toBe(close);
    });
});
