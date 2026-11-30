import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import ProjectCardCarousel from '@projects/Public/Components/ProjectCardCarousel.vue';

const SCREENSHOTS = [
    { image_url: '/assets/projects/ledger-1.png', alt_text: 'Dashboard' },
    { image_url: '/assets/projects/ledger-2.png', alt_text: 'Approvals' },
    { image_url: '/assets/projects/ledger-3.png', alt_text: 'Payments sync' },
];

function mountCarousel(props: Record<string, unknown> = {}) {
    return mount(ProjectCardCarousel, {
        props: { screenshots: SCREENSHOTS, ...props } as unknown as InstanceType<
            typeof ProjectCardCarousel
        >['$props'],
        attachTo: document.body,
    });
}

describe('ProjectCardCarousel', () => {
    beforeEach(() => {
        setActivePinia(createPinia());
        document.body.innerHTML = '';
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('renders a static image for a single screenshot (no arrows, no dots)', () => {
        const wrapper = mountCarousel({ screenshots: [SCREENSHOTS[0]] });

        expect(wrapper.find('[data-testid="project-card-carousel-carousel"]').exists()).toBe(false);
        expect(wrapper.get('img').attributes('src')).toBe('/assets/projects/ledger-1.png');
        expect(wrapper.get('img').attributes('alt')).toBe('Dashboard');
        expect(wrapper.find('[data-testid="project-card-carousel-carousel-dot-0"]').exists()).toBe(
            false,
        );
    });

    it('renders the carousel without dots for multiple screenshots', () => {
        const wrapper = mountCarousel();

        const carousel = wrapper.get('[data-testid="project-card-carousel-carousel"]');
        expect(carousel.findAll('[data-testid^="project-card-carousel-carousel-dot-"]')).toHaveLength(
            0,
        );
        expect(carousel.findAll('img')).toHaveLength(3);
        expect(carousel.find('[data-testid="project-card-carousel-carousel-next"]').exists()).toBe(
            true,
        );
    });

    it('does not navigate (bubble) when an arrow is clicked', async () => {
        const wrapper = mountCarousel();
        const clickSpy = vi.fn();
        wrapper.element.addEventListener('click', clickSpy);

        await wrapper.get('[data-testid="project-card-carousel-carousel-next"]').trigger('click');

        expect(clickSpy).not.toHaveBeenCalled();
    });

    it('auto-advances every 5 seconds and suspends during card interaction', async () => {
        vi.useFakeTimers();

        const wrapper = mountCarousel();

        await vi.advanceTimersByTimeAsync(5000);
        expect(
            wrapper
                .get('[data-testid="project-card-carousel-carousel-slide-1"]')
                .classes(),
        ).toContain('is-active');

        await wrapper.setProps({ suspend_auto_advance: true });
        await vi.advanceTimersByTimeAsync(5000);
        expect(
            wrapper
                .get('[data-testid="project-card-carousel-carousel-slide-1"]')
                .classes(),
        ).toContain('is-active');

        await wrapper.setProps({ suspend_auto_advance: false });
        await vi.advanceTimersByTimeAsync(3000);

        expect(
            wrapper
                .get('[data-testid="project-card-carousel-carousel-slide-2"]')
                .classes(),
        ).toContain('is-active');

        vi.useRealTimers();
    });

    it('renders the generated thumbnail pair on the card image', () => {
        const thumbnail = {
            url: '/assets/projects/ledger-1.thumb.webp',
            srcset: '/assets/projects/ledger-1.thumb.webp 1x, /assets/projects/ledger-1.thumb@2x.webp 2x',
        };
        const wrapper = mountCarousel({
            screenshots: [{ ...SCREENSHOTS[0], thumbnail }],
        });

        const image = wrapper.get('img');
        expect(image.attributes('src')).toBe(thumbnail.url);
        expect(image.attributes('srcset')).toBe(thumbnail.srcset);
    });

    it('falls back to the full image while the thumbnail is not ready', () => {
        const wrapper = mountCarousel({
            screenshots: [{ ...SCREENSHOTS[0], thumbnail: null }],
        });

        const image = wrapper.get('img');
        expect(image.attributes('src')).toBe('/assets/projects/ledger-1.png');
        expect(image.attributes('srcset')).toBeUndefined();
    });

    it('renders the skeleton while loading and the placeholder when empty', () => {
        const loading = mountCarousel({ is_loading: true });
        expect(loading.find('.skeleton--rectangle').exists()).toBe(true);

        const empty = mountCarousel({ screenshots: [] });
        expect(empty.find('.project-card-carousel__image--placeholder').exists()).toBe(true);
    });
});
