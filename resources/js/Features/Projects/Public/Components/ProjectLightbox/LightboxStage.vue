<script setup lang="ts">
import { Icon } from '@iconify/vue';
import { useI18n } from '@shared-cross/Composables/useI18n';
import PublicBaseSkeleton from '@shared-public/PublicBaseSkeleton.vue';
import { ref, watch } from 'vue';

import type { DetailScreenshotView } from '../../Composables/useProjectDetailPage';
import type { LightboxSlideDirection } from './useLightboxNavigation';
import { useLightboxSwipe } from './useLightboxSwipe';
import { useLightboxZoom } from './useLightboxZoom';

const props = defineProps<{
    image: DetailScreenshotView;
    active_index: number;
    direction: LightboxSlideDirection;
    total: number;
    test_id: string;
}>();

const emit = defineEmits<{
    prev: [];
    next: [];
}>();

const { t } = useI18n();

const stageEl = ref<HTMLElement | null>(null);
const viewportEl = ref<HTMLElement | null>(null);

const { isActualSize, canZoom, isLoading, isError, onImageLoad, onImageError, toggle, reset } =
    useLightboxZoom({ stageEl, viewportEl });

const { onPointerDown, onPointerUp } = useLightboxSwipe({
    is_actual_size: () => isActualSize.value,
    on_prev: () => emit('prev'),
    on_next: () => emit('next'),
});

watch(
    () => props.active_index,
    () => reset(),
);
</script>

<template>
  <div
    ref="stageEl"
    class="lightbox__stage"
    :data-testid="`${props.test_id}-stage`"
    @pointerdown="onPointerDown"
    @pointerup="onPointerUp"
  >
    <button
      v-if="!isError && (canZoom || isActualSize)"
      type="button"
      class="lightbox__zoom"
      :aria-label="isActualSize ? t('projects.fit_to_screen') : t('projects.actual_size')"
      :aria-pressed="isActualSize"
      :title="isActualSize ? t('projects.fit_to_screen') : t('projects.actual_size')"
      :data-testid="`${props.test_id}-zoom`"
      @click="toggle"
    >
      <Icon
        class="lightbox__zoom-icon"
        :icon="
          isActualSize
            ? 'heroicons:magnifying-glass-minus'
            : 'heroicons:magnifying-glass-plus'
        "
        aria-hidden="true"
      />
    </button>

    <div
      ref="viewportEl"
      class="lightbox__viewport"
      :class="{ 'lightbox__viewport--actual-size': isActualSize }"
    >
      <!-- The slide content is keyed by the active index and transitions
           with a directional fade+slide (out-in — the old slide leaves
           first, then the new one enters). The skeleton is part of the
           slide so the swap is never a sharp cut. -->
      <Transition
        :name="`lightbox-slide-${props.direction}`"
        mode="out-in"
      >
        <div
          :key="props.active_index"
          class="lightbox__slide"
        >
          <!-- The image renders underneath while loading (the skeleton
               overlays it) — the `load` event clears the loading state. -->
          <img
            v-if="!isError"
            class="lightbox__image"
            :class="{ 'is-loading': isLoading }"
            :src="props.image.image_url"
            :alt="props.image.alt_text"
            loading="lazy"
            :data-testid="`${props.test_id}-image`"
            @load="onImageLoad"
            @error="onImageError"
          >
          <div
            v-else
            class="lightbox__broken"
            :data-testid="`${props.test_id}-broken`"
          >
            {{ props.image.alt_text }}
          </div>
          <PublicBaseSkeleton
            v-if="isLoading"
            class="lightbox__skeleton"
            shape="rectangle"
            width="100%"
            height="100%"
          />
        </div>
      </Transition>
    </div>

    <button
      v-if="props.total > 1"
      type="button"
      class="lightbox__nav lightbox__nav--prev"
      :aria-label="t('projects.previous_image')"
      :data-testid="`${props.test_id}-prev`"
      @click="emit('prev')"
    >
      <Icon
        class="lightbox__nav-icon"
        icon="heroicons:chevron-left"
        aria-hidden="true"
      />
    </button>
    <button
      v-if="props.total > 1"
      type="button"
      class="lightbox__nav lightbox__nav--next"
      :aria-label="t('projects.next_image')"
      :data-testid="`${props.test_id}-next`"
      @click="emit('next')"
    >
      <Icon
        class="lightbox__nav-icon"
        icon="heroicons:chevron-right"
        aria-hidden="true"
      />
    </button>
  </div>
</template>

<style scoped>
.lightbox__zoom {
    /* The close button is absolute against the fixed, borderless
       lightbox padding box; fixed viewport offsets make the zoom control
       its exact top-left mirror regardless of the stage's padding. */
    position: fixed;
    top: var(--space-md);
    left: var(--space-md);
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    border: none;
    border-radius: var(--radius-full);
    background: rgb(255 255 255 / 12%);
    color: #fff;
    cursor: pointer;
    transition: background var(--transition-fast);
}

.lightbox__zoom:hover {
    background: rgb(255 255 255 / 24%);
}

.lightbox__zoom-icon {
    width: 1.3em;
    height: 1.3em;
}

.lightbox__stage {
    position: relative;
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 0;
    overflow: hidden;
}

.lightbox__viewport {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    touch-action: pan-y;
}

/* The actual-size viewport scrolls instead of shrinking the image. The
   slide becomes as large as the image (min 100% of the viewport), so a
   smaller image stays centred while a larger one starts at the origin. */
.lightbox__viewport--actual-size {
    display: block;
    overflow: auto;
    touch-action: auto;
    overscroll-behavior: contain;
}

.lightbox__viewport--actual-size .lightbox__slide {
    width: max-content;
    height: max-content;
    min-width: 100%;
    min-height: 100%;
}

.lightbox__viewport--actual-size .lightbox__image {
    width: auto;
    height: auto;
    max-width: none;
    max-height: none;
}

/* Firefox only: Chromium ignores the ::-webkit-scrollbar pseudo-elements
   once the standard properties are set. */
@supports (-moz-appearance: none) {
    .lightbox__viewport--actual-size {
        scrollbar-width: thin;
        scrollbar-color: rgb(255 255 255 / 35%) transparent;
    }
}

.lightbox__viewport--actual-size::-webkit-scrollbar {
    width: 6px;
    height: 6px;
}

.lightbox__viewport--actual-size::-webkit-scrollbar-thumb {
    border-radius: 9999px;
    background: rgb(255 255 255 / 30%);
}

.lightbox__viewport--actual-size::-webkit-scrollbar-thumb:hover {
    background: rgb(255 255 255 / 50%);
}

.lightbox__viewport--actual-size::-webkit-scrollbar-track {
    background: transparent;
}

.lightbox__viewport--actual-size::-webkit-scrollbar-button {
    display: none;
}

.lightbox__viewport--actual-size::-webkit-scrollbar-corner {
    background: transparent;
}

/* The keyed slide wrapper: fills the viewport, centers its content (the
   image is `max-width/max-height: 100%` — same result as the stage's
   own centering before the transition wrap). */
.lightbox__slide {
    position: relative;
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
}

.lightbox__skeleton {
    position: absolute;
    inset: 0;
    max-width: none;
    max-height: none;
    border-radius: var(--radius-md);
}

.lightbox__image {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
    border-radius: var(--radius-md);
    box-shadow: var(--shadow-xl);
}

.lightbox__image.is-loading {
    visibility: hidden;
}

.lightbox__broken {
    display: flex;
    align-items: center;
    justify-content: center;
    max-width: 80%;
    padding: var(--space-xl);
    border: 1px dashed rgb(255 255 255 / 35%);
    border-radius: var(--radius-md);
    color: rgb(255 255 255 / 70%);
    text-align: center;
}

.lightbox__nav {
    position: absolute;
    top: 50%;
    transform: translateY(-50%);
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    border: none;
    border-radius: var(--radius-full);
    background: rgb(255 255 255 / 12%);
    color: #fff;
    cursor: pointer;
    transition: background var(--transition-fast);
}

.lightbox__nav:hover {
    background: rgb(255 255 255 / 24%);
}

.lightbox__nav--prev {
    left: var(--space-md);
}

.lightbox__nav--next {
    right: var(--space-md);
}

.lightbox__nav-icon {
    width: 1.4em;
    height: 1.4em;
}

/* The slide change transition: a directional fade + short horizontal
   slide, so prev/next never cut abruptly. The leave runs first (out-in),
   then the new slide enters from the opposite side. */
.lightbox-slide-forward-enter-active,
.lightbox-slide-forward-leave-active,
.lightbox-slide-backward-enter-active,
.lightbox-slide-backward-leave-active {
    transition:
        opacity var(--transition-normal) var(--ease-out),
        transform var(--transition-normal) var(--ease-out);
}

.lightbox-slide-forward-enter-from {
    opacity: 0;
    transform: translateX(5%);
}

.lightbox-slide-forward-leave-to {
    opacity: 0;
    transform: translateX(-5%);
}

.lightbox-slide-backward-enter-from {
    opacity: 0;
    transform: translateX(-5%);
}

.lightbox-slide-backward-leave-to {
    opacity: 0;
    transform: translateX(5%);
}
</style>
