<!-- ProjectLightbox — the full-screen project screenshot viewer used by the detail gallery and the admin media section. The complex component's ORCHESTRATOR: image navigation and wrap live in `useLightboxNavigation`, the dialog focus trap/scroll lock/keyboard in `useLightboxDialog`; the stage (image, loading/broken states, fit/actual-size zoom and swipe) renders through `LightboxStage`, the thumbnail strip through `LightboxThumbnails` and the caption through `LightboxCaption`. -->
<script setup lang="ts">
import { Icon } from '@iconify/vue';
import { useI18n } from '@shared-cross/Composables/useI18n';

import type { DetailScreenshotView } from '../../Composables/useProjectDetailPage';
import LightboxCaption from './LightboxCaption.vue';
import LightboxStage from './LightboxStage.vue';
import LightboxThumbnails from './LightboxThumbnails.vue';
import { useLightboxDialog } from './useLightboxDialog';
import { useLightboxNavigation } from './useLightboxNavigation';

const props = withDefaults(
    defineProps<{
        modelValue: boolean;
        images?: DetailScreenshotView[];
        start_index?: number;
        return_focus_el?: HTMLElement | null;
        test_id?: string;
    }>(),
    {
        images: () => [],
        start_index: 0,
        return_focus_el: null,
        test_id: 'project-lightbox',
    },
);

const emit = defineEmits<{
    'update:modelValue': [value: boolean];
    navigate: [index: number];
}>();

const { t } = useI18n();

const { activeIndex, current, total, direction, goTo, prev, next, resetTo } = useLightboxNavigation(
    {
        images: () => props.images,
        start_index: () => props.start_index,
        onNavigate: (index) => emit('navigate', index),
    },
);

function close(): void {
    if (props.modelValue) {
        emit('update:modelValue', false);
    }
}

const { setPanelEl } = useLightboxDialog({
    model_value: () => props.modelValue,
    return_focus_el: () => props.return_focus_el,
    on_open: () => resetTo(props.start_index),
    on_close: close,
    on_prev: prev,
    on_next: next,
    on_first: () => goTo(0),
    on_last: () => goTo(total.value - 1),
});
</script>

<template>
  <Teleport to="body">
    <Transition name="lightbox">
      <div
        v-if="props.modelValue"
        :ref="setPanelEl"
        class="lightbox"
        role="dialog"
        aria-modal="true"
        :aria-label="t('projects.lightbox_label')"
        :data-testid="props.test_id"
        @click.self="close"
      >
        <button
          type="button"
          class="lightbox__close"
          :aria-label="t('projects.close_lightbox')"
          :data-testid="`${props.test_id}-close`"
          @click="close"
        >
          <Icon
            class="lightbox__close-icon"
            icon="heroicons:x-mark"
            aria-hidden="true"
          />
        </button>

        <LightboxStage
          v-if="current !== null"
          :image="current"
          :active_index="activeIndex"
          :direction="direction"
          :total="total"
          :test_id="props.test_id"
          @prev="prev"
          @next="next"
        />

        <LightboxThumbnails
          v-if="total > 1"
          :images="props.images"
          :active_index="activeIndex"
          :test_id="props.test_id"
          @select="goTo"
        />

        <LightboxCaption
          v-if="current !== null"
          :title="current.title"
          :description="current.description"
          :solo="total < 2"
          :test_id="props.test_id"
        />
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.lightbox {
    position: fixed;
    inset: 0;
    z-index: var(--z-modal);
    display: flex;
    flex-direction: column;
    background: rgb(0 0 0 / 88%);
    padding: var(--space-lg);
    overflow: hidden;
}

.lightbox__close {
    position: absolute;
    top: var(--space-md);
    right: var(--space-md);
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

.lightbox__close:hover {
    background: rgb(255 255 255 / 24%);
}

.lightbox__close-icon {
    width: 1.3em;
    height: 1.3em;
}

.lightbox-enter-active,
.lightbox-leave-active {
    transition: opacity var(--transition-normal) var(--ease-out);
}

.lightbox-enter-from,
.lightbox-leave-to {
    opacity: 0;
}
</style>
