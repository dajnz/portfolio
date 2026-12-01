<script setup lang="ts">
const props = defineProps<{
    title: string;
    description: string;
    solo: boolean;
    test_id: string;
}>();
</script>

<template>
  <div
    class="lightbox__caption"
    :class="{ 'lightbox__caption--solo': props.solo }"
    :data-testid="`${props.test_id}-caption`"
  >
    <h3
      class="lightbox__caption-title"
      :title="props.title"
    >
      {{ props.title }}
    </h3>
    <p
      v-if="props.description !== ''"
      class="lightbox__caption-desc"
      :title="props.description"
    >
      {{ props.description }}
    </p>
  </div>
</template>

<style scoped>
.lightbox__caption {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-xs);
    width: min(80vw, 1100px);
    height: calc(2 * 1.75rem + var(--space-xs) + var(--space-md));
    margin: 0 auto;
    padding-bottom: var(--space-md);
    text-align: center;
    color: #fff;
}

.lightbox__caption--solo {
    margin-top: var(--space-md);
}

.lightbox__caption-title,
.lightbox__caption-desc {
    height: 1.75rem;
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    line-height: 1.75rem;
    margin: 0;
}

.lightbox__caption-title {
    max-width: min(25vw, 480px);
    font-size: var(--font-size-lg);
    font-weight: var(--font-bold);
}

.lightbox__caption-desc {
    max-width: min(33vw, 720px);
    font-size: var(--font-size-sm);
    color: rgb(255 255 255 / 75%);
}

@media (width < 768px) {
    .lightbox__caption {
        display: block;
        height: auto;
        margin-top: var(--space-md);
    }

    .lightbox__caption-title {
        display: -webkit-box;
        height: calc(2em * var(--line-height-tight));
        max-width: none;
        white-space: normal;
        line-height: var(--line-height-tight);
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
    }

    .lightbox__caption-desc {
        display: none;
    }
}
</style>
