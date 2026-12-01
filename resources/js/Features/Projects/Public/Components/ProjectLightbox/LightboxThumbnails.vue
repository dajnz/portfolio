<script setup lang="ts">
import { useI18n } from '@shared-cross/Composables/useI18n';
import { nextTick, ref, watch } from 'vue';

import type { DetailScreenshotView } from '../../Composables/useProjectDetailPage';

const props = defineProps<{
    images: DetailScreenshotView[];
    active_index: number;
    test_id: string;
}>();

const emit = defineEmits<{
    select: [index: number];
}>();

const { t } = useI18n();

const thumbEls = ref<HTMLElement[]>([]);

watch(
    () => props.active_index,
    () => {
        nextTick(() => {
            const thumb = thumbEls.value[props.active_index];
            thumb?.scrollIntoView({ block: 'nearest', inline: 'center' });
        });
    },
    { immediate: true },
);
</script>

<template>
  <div
    class="lightbox__thumbs"
    :data-testid="`${props.test_id}-thumbs`"
  >
    <button
      v-for="(image, index) in props.images"
      :key="image.image_url"
      ref="thumbEls"
      type="button"
      class="lightbox__thumb"
      :class="{ 'is-active': index === props.active_index }"
      :aria-label="t('projects.view_image', { number: index + 1, title: image.title })"
      :aria-current="index === props.active_index ? 'true' : undefined"
      :data-testid="`${props.test_id}-thumb-${index}`"
      @click="emit('select', index)"
    >
      <img
        :src="image.image_url"
        alt=""
        width="160"
        height="90"
        loading="lazy"
      >
    </button>
  </div>
</template>

<style scoped>
.lightbox__thumbs {
    display: flex;
    justify-content: center;
    gap: var(--space-sm);
    padding: var(--space-md) 0 var(--space-sm);
    overflow: auto hidden;
}

/* Firefox only: Chromium ignores the ::-webkit-scrollbar pseudo-elements
   once the standard properties are set. */
@supports (-moz-appearance: none) {
    .lightbox__thumbs {
        scrollbar-width: thin;
        scrollbar-color: rgb(255 255 255 / 35%) transparent;
    }
}

.lightbox__thumbs::-webkit-scrollbar {
    width: 6px;
    height: 6px;
}

.lightbox__thumbs::-webkit-scrollbar-thumb {
    border-radius: 9999px;
    background: rgb(255 255 255 / 30%);
}

.lightbox__thumbs::-webkit-scrollbar-thumb:hover {
    background: rgb(255 255 255 / 50%);
}

.lightbox__thumbs::-webkit-scrollbar-track {
    background: transparent;
}

.lightbox__thumbs::-webkit-scrollbar-button {
    display: none;
}

.lightbox__thumb {
    flex-shrink: 0;
    width: 88px;
    height: 50px;
    padding: 0;
    border: 2px solid transparent;
    border-radius: var(--radius-sm);
    overflow: hidden;
    cursor: pointer;
    background: transparent;
    transition: border-color var(--transition-fast);
}

.lightbox__thumb img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
}

.lightbox__thumb.is-active,
.lightbox__thumb[aria-current='true'] {
    border-color: var(--color-accent);
}

@media (width < 768px) {
    .lightbox__thumbs {
        display: none;
    }
}
</style>
