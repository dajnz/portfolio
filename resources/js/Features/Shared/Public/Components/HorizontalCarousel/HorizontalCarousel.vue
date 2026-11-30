<!-- HorizontalCarousel — the scroll-snap carousel used by ScreenshotsGallery and ProjectCardCarousel. The complex component's ORCHESTRATOR: navigation and the fade-through wrap live in `useCarouselNavigation`, the interaction-aware timer in `useCarouselAutoAdvance`, pointer swipes in `useCarouselSwipe` and the click-through arrow/dot guard in `useCarouselClickGuard`; the dot strip renders through `CarouselDots`. -->
<script setup lang="ts">
import { Icon } from '@iconify/vue';
import { useI18n } from '@shared-cross/Composables/useI18n';
import { useReducedMotion } from '@shared-cross/Composables/useReducedMotion';
import { computed, ref, watch } from 'vue';

import CarouselDots from './CarouselDots.vue';
import { useCarouselAutoAdvance } from './useCarouselAutoAdvance';
import { useCarouselClickGuard } from './useCarouselClickGuard';
import { CAROUSEL_WRAP_FADE_MS, useCarouselNavigation } from './useCarouselNavigation';
import { useCarouselSwipe } from './useCarouselSwipe';

const props = withDefaults(
    defineProps<{
        items: unknown[];
        item_key?: string;
        show_arrows?: boolean;
        show_dots?: boolean;
        auto_advance_ms?: number | null;
        gap?: string;
        slides_per_view?: number;
        arrows_on_hover?: boolean;
        suspend_auto_advance?: boolean;
        test_id?: string;
    }>(),
    {
        item_key: 'id',
        show_arrows: true,
        show_dots: false,
        auto_advance_ms: null,
        gap: '16px',
        slides_per_view: 1,
        arrows_on_hover: false,
        suspend_auto_advance: false,
        test_id: 'carousel',
    },
);

const emit = defineEmits<{ change: [index: number] }>();

const { t } = useI18n();
const { prefersReduced } = useReducedMotion();

const rootEl = ref<HTMLElement | null>(null);
const trackEl = ref<HTMLElement | null>(null);

const { activeIndex, wrapping, totalSlides, hasMultipleSlides, goTo, prev, next, onKeydown } =
    useCarouselNavigation({
        trackEl,
        items: () => props.items,
        slides_per_view: () => props.slides_per_view,
        prefersReduced: () => prefersReduced.value,
    });

const { hold, release, noteInteraction } = useCarouselAutoAdvance({
    interval_ms: () => props.auto_advance_ms,
    suspend: () => props.suspend_auto_advance,
    prefersReduced: () => prefersReduced.value,
    onAdvance: next,
});

const { onPointerDown, onPointerUp, onPointerCancel } = useCarouselSwipe({
    onStep: (direction) => goTo(activeIndex.value + direction),
    onHold: () => hold('drag'),
    onRelease: () => release('drag'),
});

useCarouselClickGuard({
    rootEl,
    onPrev: prev,
    onNext: next,
    onDot: goTo,
    onInteraction: noteInteraction,
});

function itemKey(item: unknown): string {
    const value = (item as Record<string, unknown>)[props.item_key];

    return String(value ?? '');
}

function onPrevClick(): void {
    noteInteraction();
    prev();
}

function onNextClick(): void {
    noteInteraction();
    next();
}

function onDotSelect(index: number): void {
    noteInteraction();
    goTo(index);
}

const itemKeys = computed(() => props.items.map(itemKey));
const viewportStyle = computed(() => ({
    '--carousel-gap': props.gap,
    '--carousel-slides': props.slides_per_view,
    '--carousel-wrap-fade': `${CAROUSEL_WRAP_FADE_MS}ms`,
}));
const rootClass = computed(() => ({
    'carousel--hover-arrows': props.arrows_on_hover,
    'carousel--wrapping': wrapping.value,
}));

watch(activeIndex, (index) => {
    emit('change', index);
});
</script>

<template>
  <div
    ref="rootEl"
    class="carousel"
    :class="rootClass"
    :data-testid="props.test_id"
    @keydown="onKeydown"
    @pointerenter="hold('hover')"
    @pointerleave="release('hover')"
    @focusin="hold('focus')"
    @focusout="release('focus')"
  >
    <div
      class="carousel__viewport"
      :style="viewportStyle"
    >
      <div
        ref="trackEl"
        class="carousel__track"
        role="group"
        aria-roledescription="carousel"
        :data-testid="`${props.test_id}-track`"
        @pointerdown="onPointerDown"
        @pointerup="onPointerUp"
        @pointercancel="onPointerCancel"
      >
        <div
          v-for="(item, index) in props.items"
          :key="itemKeys[index]"
          class="carousel__slide"
          :class="{ 'is-active': index === activeIndex }"
          role="group"
          :aria-label="t('common.slide_of', { current: index + 1, total: totalSlides })"
          :data-testid="`${props.test_id}-slide-${index}`"
        >
          <slot
            :item="item"
            :index="index"
            :is_active="index === activeIndex"
          />
        </div>
      </div>
      <button
        v-if="props.show_arrows && hasMultipleSlides"
        type="button"
        class="carousel__arrow carousel__arrow--prev"
        :aria-label="t('common.previous')"
        :data-testid="`${props.test_id}-prev`"
        @click.stop="onPrevClick"
        @mousedown.stop
        @pointerdown.stop
      >
        <Icon
          class="carousel__arrow-icon"
          icon="heroicons:chevron-left"
          aria-hidden="true"
        />
      </button>
      <button
        v-if="props.show_arrows && hasMultipleSlides"
        type="button"
        class="carousel__arrow carousel__arrow--next"
        :aria-label="t('common.next')"
        :data-testid="`${props.test_id}-next`"
        @click.stop="onNextClick"
        @mousedown.stop
        @pointerdown.stop
      >
        <Icon
          class="carousel__arrow-icon"
          icon="heroicons:chevron-right"
          aria-hidden="true"
        />
      </button>
    </div>
    <CarouselDots
      v-if="props.show_dots && hasMultipleSlides"
      :keys="itemKeys"
      :active_index="activeIndex"
      :test_id="props.test_id"
      @select="onDotSelect"
    />
  </div>
</template>

<style scoped>
.carousel__viewport {
    position: relative;
    overflow: hidden;
}

.carousel__track {
    display: flex;
    overflow-x: auto;
    scroll-snap-type: x mandatory;
    scrollbar-width: none;
    border-radius: var(--radius-md);
    transition: opacity var(--carousel-wrap-fade) var(--ease-out);
}

/* The wrap-around repositions the track instantly; fading it out first
   hides the rewind so only the previous and next images are seen. */
.carousel--wrapping .carousel__track {
    opacity: 0;
}

.carousel__track::-webkit-scrollbar {
    display: none;
}

.carousel__slide {
    flex: 0 0 calc((100% - var(--carousel-gap) * (var(--carousel-slides) - 1)) / var(--carousel-slides));
    scroll-snap-align: start;
    margin-right: var(--carousel-gap);
}

.carousel__slide:last-child {
    margin-right: 0;
}

.carousel__arrow {
    position: absolute;
    top: 50%;
    transform: translateY(-50%);
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border: 1px solid rgb(255 255 255 / 70%);
    border-radius: var(--radius-full);
    background: rgb(22 33 27 / 55%);
    color: #fff;
    box-shadow: 0 2px 4px rgb(22 33 27 / 35%);
    cursor: pointer;
    transition: opacity var(--transition-fast);
}

.carousel__arrow:hover {
    background: rgb(22 33 27 / 75%);
}

/* Hover-capable pointers reveal the arrows over the image and while any
   part of the carousel is focused; touch devices keep them visible. */
@media (hover: hover) {
    .carousel--hover-arrows .carousel__arrow {
        opacity: 0;
    }

    .carousel--hover-arrows .carousel__viewport:hover .carousel__arrow,
    .carousel--hover-arrows:focus-within .carousel__arrow {
        opacity: 1;
    }
}

.carousel__arrow--prev {
    left: var(--space-sm);
}

.carousel__arrow--next {
    right: var(--space-sm);
}

.carousel__arrow-icon {
    width: 1.25em;
    height: 1.25em;
}

@media (prefers-reduced-motion: no-preference) {
    .carousel__track {
        scroll-behavior: smooth;
    }
}
</style>
