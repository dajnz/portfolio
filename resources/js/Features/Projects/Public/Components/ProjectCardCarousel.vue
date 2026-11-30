<script setup lang="ts">
import HorizontalCarousel from '@shared-public/HorizontalCarousel/HorizontalCarousel.vue';
import PublicBaseSkeleton from '@shared-public/PublicBaseSkeleton.vue';
import PublicImagePlaceholder from '@shared-public/PublicImagePlaceholder.vue';
import { computed } from 'vue';

import type { ScreenshotView } from '../Composables/useProjectsIndexPage';

const props = withDefaults(
    defineProps<{
        screenshots?: ScreenshotView[];
        is_loading?: boolean;
        suspend_auto_advance?: boolean;
        test_id?: string;
    }>(),
    {
        screenshots: () => [],
        is_loading: false,
        suspend_auto_advance: false,
        test_id: 'project-card-carousel',
    },
);

const single = computed(() => props.screenshots.length === 1);
const activeScreenshot = computed(() => props.screenshots[0] ?? null);
</script>

<template>
  <div
    class="project-card-carousel"
    :data-testid="props.test_id"
  >
    <PublicBaseSkeleton
      v-if="props.is_loading"
      shape="rectangle"
      width="100%"
      height="180px"
    />
    <div
      v-else-if="props.screenshots.length > 0"
      class="project-card-carousel__image"
    >
      <img
        v-if="single"
        :src="activeScreenshot?.thumbnail?.url ?? activeScreenshot?.image_url"
        :srcset="activeScreenshot?.thumbnail?.srcset"
        :alt="activeScreenshot?.alt_text ?? ''"
        width="800"
        height="450"
        fetchpriority="high"
      >
      <HorizontalCarousel
        v-else
        :items="props.screenshots"
        item_key="image_url"
        :show_arrows="true"
        :auto_advance_ms="5000"
        :suspend_auto_advance="props.suspend_auto_advance"
        arrows_on_hover
        :test_id="`${props.test_id}-carousel`"
      >
        <template #default="{ item, index }">
          <img
            :src="(item as ScreenshotView).thumbnail?.url ?? (item as ScreenshotView).image_url"
            :srcset="(item as ScreenshotView).thumbnail?.srcset"
            :alt="(item as ScreenshotView).alt_text"
            width="800"
            height="450"
            :loading="index === 0 ? undefined : 'lazy'"
            :fetchpriority="index === 0 ? 'high' : undefined"
          >
        </template>
      </HorizontalCarousel>
    </div>
    <div
      v-else
      class="project-card-carousel__image project-card-carousel__image--placeholder"
    >
      <PublicImagePlaceholder variant="plain" />
    </div>
  </div>
</template>

<style scoped>
.project-card-carousel__image {
    border-radius: var(--radius-md);
    overflow: hidden;
    margin-bottom: var(--space-md);
    background: var(--color-bg-inactive);
}

.project-card-carousel__image img {
    display: block;
    width: 100%;
    aspect-ratio: 16 / 9;
    object-fit: cover;
    object-position: top;
}

.project-card-carousel__image--placeholder {
    aspect-ratio: 16 / 9;
}
</style>
