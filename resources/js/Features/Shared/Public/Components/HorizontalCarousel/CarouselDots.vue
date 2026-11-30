<script setup lang="ts">
import { useI18n } from '@shared-cross/Composables/useI18n';
import { useReducedMotion } from '@shared-cross/Composables/useReducedMotion';
import { ref, watch } from 'vue';

const props = defineProps<{
    keys: string[];
    active_index: number;
    test_id: string;
}>();

const emit = defineEmits<{ select: [index: number] }>();

const { t } = useI18n();
const { prefersReduced } = useReducedMotion();

const dotsEl = ref<HTMLElement | null>(null);

function centerActiveDot(index: number): void {
    const dots = dotsEl.value;
    if (dots === null) {
        return;
    }

    const dot = dots.children[index];
    if (!(dot instanceof HTMLElement) || typeof dots.scrollTo !== 'function') {
        return;
    }

    const left = dot.offsetLeft - (dots.clientWidth - dot.offsetWidth) / 2;

    dots.scrollTo({
        left: Math.max(0, left),
        behavior: prefersReduced.value ? 'auto' : 'smooth',
    });
}

watch(
    () => props.active_index,
    (index) => {
        centerActiveDot(index);
    },
);
</script>

<template>
  <div
    ref="dotsEl"
    class="carousel__dots"
  >
    <button
      v-for="(key, index) in props.keys"
      :key="`dot-${key}`"
      type="button"
      class="carousel__dot"
      :class="{ 'is-active': index === props.active_index }"
      :aria-label="t('common.go_to_slide', { number: index + 1 })"
      :aria-current="index === props.active_index ? 'true' : undefined"
      :data-testid="`${props.test_id}-dot-${index}`"
      @click.stop="emit('select', index)"
      @mousedown.stop
      @pointerdown.stop
    />
  </div>
</template>

<style scoped>
/* A large gallery can exceed the strip width: the dots stay at their
   fixed size and the strip scrolls horizontally instead of compressing
   them. `safe center` keeps the first dots reachable while overflowing. */
.carousel__dots {
    display: flex;
    justify-content: safe center;
    gap: 8px;
    padding: var(--space-md) 0 var(--space-xs);
    overflow-x: auto;
    scrollbar-width: none;
}

.carousel__dots::-webkit-scrollbar {
    display: none;
}

.carousel__dot {
    flex: 0 0 auto;
    width: 12px;
    height: 12px;
    border: none;
    border-radius: var(--radius-full);
    background: var(--color-border-strong);
    cursor: pointer;
    padding: 0;
    transition: background var(--transition-fast);
}

.carousel__dot.is-active,
.carousel__dot[aria-current='true'] {
    background: var(--color-accent);
}

/* Below the small-screen breakpoint the dots are too small to tap and the
   two arrow buttons already cover navigation, so only large screens keep
   them. */
@media (width < 768px) {
    .carousel__dots {
        display: none;
    }
}
</style>
