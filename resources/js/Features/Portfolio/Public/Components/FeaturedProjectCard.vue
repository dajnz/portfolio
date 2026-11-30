<script setup lang="ts">
import TechSkillTag from '@shared-cross/Components/TechSkillTag.vue';
import { useI18n } from '@shared-cross/Composables/useI18n';
import PublicImagePlaceholder from '@shared-public/PublicImagePlaceholder.vue';
import { computed } from 'vue';

import type { FeaturedProjectView } from '../Composables/useLandingPage';
import { usePublicIconsReady } from '../iconRegistration';

const MAX_VISIBLE_TAGS = 3;

const props = withDefaults(
    defineProps<{
        project?: FeaturedProjectView | null;
        tags_linked?: boolean;
        test_id?: string;
    }>(),
    {
        project: null,
        tags_linked: false,
        test_id: 'featured-project-card',
    },
);

const { t } = useI18n();
const iconsReady = usePublicIconsReady();

const visibleTags = computed(() => props.project?.tech_tags.slice(0, MAX_VISIBLE_TAGS) ?? []);
const overflowCount = computed(() =>
    Math.max(0, (props.project?.tech_tags.length ?? 0) - MAX_VISIBLE_TAGS),
);
const overflowNames = computed(
    () =>
        props.project?.tech_tags
            .slice(MAX_VISIBLE_TAGS)
            .map((tag) => tag.name)
            .join(', ') ?? '',
);
</script>

<template>
  <div
    v-if="props.project !== null"
    class="card card--hoverable project-card"
    :data-testid="props.test_id"
  >
    <!-- The stretched overlay link keeps the whole card clickable while
         staying a DOM sibling of the card's own filter-chip links
         (nested anchors would be invalid HTML). -->
    <a
      class="project-card__link"
      :href="`/projects/${props.project.slug}`"
      :aria-label="props.project.title"
    />
    <img
      v-if="props.project.cover_image"
      class="card__image project-card__image"
      :src="props.project.cover_thumbnail?.url ?? props.project.cover_image"
      :srcset="props.project.cover_thumbnail?.srcset"
      :alt="props.project.title"
      width="800"
      height="450"
      loading="lazy"
    >
    <div
      v-else
      class="card__image project-card__image"
    >
      <PublicImagePlaceholder :test_id="`${props.test_id}-placeholder`" />
    </div>
    <div class="card__content project-card__content">
      <h3 class="card__title project-card__title">
        {{ props.project.title }}
      </h3>
      <p class="card__description project-card__description">
        {{ props.project.brief_description }}
      </p>
      <div
        v-if="iconsReady && props.project.tech_tags.length > 0"
        class="card__tags project-card__tags"
      >
        <TechSkillTag
          v-for="tag in visibleTags"
          :key="tag.id"
          :skill="tag"
          :linked="props.tags_linked"
          :href="props.tags_linked ? `/projects?tags=${tag.id}` : undefined"
        />
        <span
          v-if="overflowCount > 0"
          class="project-card__tag-overflow"
          :aria-label="t('projects.more_tags', { count: overflowCount, names: overflowNames })"
          :title="overflowNames"
          :data-testid="`${props.test_id}-tags-overflow`"
        >
          +{{ overflowCount }}
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.project-card {
    display: block;
    position: relative;
    color: inherit;
    text-decoration: none;
}

/* The stretched whole-card link overlays the container; the card's own
   links (tech-tag chips) sit above it on their own layer. */
.project-card__link {
    position: absolute;
    inset: 0;
    z-index: 1;
}

.project-card__tags {
    position: relative;
    z-index: 2;
}

/* The "+N" overflow chip mirrors the TechSkillTag look (the shared
   component's scoped styles cannot reach this element — its own scope
   attribute belongs to this component). */
.project-card__tag-overflow {
    display: inline-flex;
    align-items: center;
    padding: 0.2em 0.65em;
    font-size: var(--font-size-sm);
    font-weight: var(--font-medium);
    color: var(--color-text-secondary);
    background: var(--color-bg-inactive);
    border: 1px dashed var(--color-border);
    border-radius: var(--radius-full);
    white-space: nowrap;
}

/* The image IS the `.card__image` slot: the global class supplies the
   16/9 frame, this crops non-16:9 uploads from the top. */
.project-card__image {
    object-fit: cover;
    object-position: top;
}
</style>
