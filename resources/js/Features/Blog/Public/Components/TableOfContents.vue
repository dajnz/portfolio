<script setup lang="ts">
import type { ArticleHeading } from '@blog/Public/Composables/useBlogArticlePage';
import { useTocScrollSpy } from '@blog/Public/Composables/useTocScrollSpy';
import { useI18n } from '@shared-cross/Composables/useI18n';
import PublicBaseButton from '@shared-public/PublicBaseButton.vue';
import { computed, nextTick, onMounted, ref, watch } from 'vue';

const TOC_FILTER_THRESHOLD = 30;

const props = withDefaults(
    defineProps<{
        headings?: ArticleHeading[];
        target_selector?: string;
        test_id?: string;
    }>(),
    {
        headings: () => [],
        target_selector: '',
        test_id: 'blog-toc',
    },
);

const emit = defineEmits<{ navigate: [id: string] }>();

const { t } = useI18n();
const { activeId, activate } = useTocScrollSpy(
    () => props.headings,
    () => props.target_selector,
);

const isMobileOpen = ref(false);
const mounted = ref(false);
const mobileEl = ref<HTMLElement | null>(null);
const desktopScrollEl = ref<HTMLElement | null>(null);
const mobileScrollEl = ref<HTMLElement | null>(null);
const filterQuery = ref('');

const showFilter = computed(() => props.headings.length > TOC_FILTER_THRESHOLD);

const visibleHeadings = computed(() => {
    const query = filterQuery.value.trim().toLowerCase();

    if (!showFilter.value || query === '') {
        return props.headings;
    }

    return props.headings.filter((heading) => heading.text.toLowerCase().includes(query));
});

function prefersReducedMotion(): boolean {
    return (
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
}

function centerActiveItem(container: HTMLElement | null): void {
    if (container === null || container.clientHeight === 0) {
        return;
    }

    const item = container.querySelector<HTMLElement>('.table-of-contents__link.is-active');

    if (item === null) {
        return;
    }

    const containerRect = container.getBoundingClientRect();
    const itemRect = item.getBoundingClientRect();
    const centeredTop =
        container.scrollTop +
        itemRect.top -
        containerRect.top -
        (container.clientHeight - itemRect.height) / 2;

    container.scrollTo({
        top: Math.max(0, centeredTop),
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
}

function scrollDesktopListToTop(): void {
    if (desktopScrollEl.value !== null) {
        desktopScrollEl.value.scrollTop = 0;
    }
}

function navigate(id: string): void {
    activate(id);
    emit('navigate', id);
    isMobileOpen.value = false;
}

function closeMobile(): void {
    if (!isMobileOpen.value) {
        return;
    }

    isMobileOpen.value = false;
    mobileEl.value?.querySelector<HTMLElement>('button')?.focus();
}

onMounted(() => {
    mounted.value = true;
});

watch(activeId, () => {
    void nextTick(() => {
        centerActiveItem(desktopScrollEl.value);

        if (isMobileOpen.value) {
            centerActiveItem(mobileScrollEl.value);
        }
    });
});

watch(isMobileOpen, (open) => {
    if (!open) {
        return;
    }

    void nextTick(() => {
        centerActiveItem(mobileScrollEl.value);
    });
});

watch(
    () => props.headings,
    () => {
        filterQuery.value = '';
        scrollDesktopListToTop();
    },
    { flush: 'post' },
);

watch(filterQuery, scrollDesktopListToTop);
</script>

<template>
  <aside
    class="table-of-contents"
    data-state="desktop"
    :aria-label="t('blog.table_of_contents')"
    :data-testid="props.test_id"
  >
    <h2 class="table-of-contents__title">
      {{ t('blog.table_of_contents') }}
    </h2>
    <p
      v-if="props.headings.length === 0"
      class="table-of-contents__empty"
      :data-testid="`${props.test_id}-empty`"
    >
      {{ t('blog.toc_empty') }}
    </p>
    <template v-else>
      <div
        v-if="showFilter"
        class="table-of-contents__filter"
      >
        <input
          v-model="filterQuery"
          class="table-of-contents__filter-input"
          type="search"
          :placeholder="t('blog.toc_filter_placeholder')"
          :aria-label="t('blog.toc_filter_placeholder')"
          :data-testid="`${props.test_id}-filter`"
        >
      </div>
      <div
        ref="desktopScrollEl"
        class="table-of-contents__scroll"
      >
        <p
          v-if="visibleHeadings.length === 0"
          class="table-of-contents__empty"
          :data-testid="`${props.test_id}-no-matches`"
        >
          {{ t('blog.toc_no_matches') }}
        </p>
        <ul
          v-else
          class="table-of-contents__list"
        >
          <li
            v-for="heading in visibleHeadings"
            :key="heading.id"
          >
            <button
              class="table-of-contents__link"
              :class="{
                'is-active': activeId === heading.id,
                'table-of-contents__link--sub': heading.level === 3,
              }"
              type="button"
              :title="heading.text"
              :aria-current="activeId === heading.id ? 'true' : undefined"
              :data-testid="`${props.test_id}-link-${heading.id}`"
              @click="navigate(heading.id)"
            >
              {{ heading.text }}
            </button>
          </li>
        </ul>
      </div>
    </template>
  </aside>

  <Teleport
    v-if="mounted"
    to="body"
  >
    <div
      ref="mobileEl"
      class="toc-mobile"
      :data-testid="`${props.test_id}-mobile`"
      @keydown.escape="closeMobile"
    >
      <PublicBaseButton
        variant="icon-only"
        icon="heroicons:list-bullet"
        class="toc-mobile__toggle"
        :aria-label="t('blog.table_of_contents')"
        :aria-expanded="isMobileOpen ? 'true' : 'false'"
        :aria-controls="`${props.test_id}-mobile-panel`"
        :test_id="`${props.test_id}-mobile-toggle`"
        @click="isMobileOpen = !isMobileOpen"
      />
      <div
        v-if="isMobileOpen"
        :id="`${props.test_id}-mobile-panel`"
        class="toc-mobile__panel"
        data-state="mobile"
      >
        <h2 class="table-of-contents__title">
          {{ t('blog.table_of_contents') }}
        </h2>
        <p
          v-if="props.headings.length === 0"
          class="table-of-contents__empty"
          :data-testid="`${props.test_id}-mobile-empty`"
        >
          {{ t('blog.toc_empty') }}
        </p>
        <div
          v-else
          ref="mobileScrollEl"
          class="table-of-contents__scroll"
        >
          <ul class="table-of-contents__list">
            <li
              v-for="heading in props.headings"
              :key="`mobile-${heading.id}`"
            >
              <button
                class="table-of-contents__link"
                :class="{
                  'is-active': activeId === heading.id,
                  'table-of-contents__link--sub': heading.level === 3,
                }"
                type="button"
                :title="heading.text"
                :aria-current="activeId === heading.id ? 'true' : undefined"
                :data-testid="`${props.test_id}-mobile-link-${heading.id}`"
                @click="navigate(heading.id)"
              >
                {{ heading.text }}
              </button>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.table-of-contents {
    position: sticky;
    top: calc(var(--header-height) + var(--space-xl));
    display: flex;
    flex-direction: column;
    max-height: calc(100vh - var(--header-height) - var(--space-xl) - var(--space-xl));
    padding: var(--space-lg);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    background: var(--glass-bg);
    backdrop-filter: blur(var(--glass-blur));
}

.table-of-contents__title {
    flex-shrink: 0;
    font-size: var(--font-size-xs);
    font-weight: var(--font-semibold);
    text-transform: uppercase;
    letter-spacing: var(--letter-spacing-wide);
    color: var(--color-text-secondary);
    margin-bottom: var(--space-md);
}

.table-of-contents__filter {
    flex-shrink: 0;
    margin-bottom: var(--space-md);
}

.table-of-contents__filter-input {
    display: block;
    width: 100%;
    height: 2.25rem;
    padding: 0 var(--space-sm);
    font-family: var(--font-sans);
    font-size: var(--font-size-sm);
    color: var(--color-text-primary);
    background: var(--color-surface-secondary);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    transition: border-color var(--transition-fast) var(--ease-default);
}

.table-of-contents__filter-input::placeholder {
    color: var(--color-text-tertiary);
}

.table-of-contents__filter-input:hover {
    border-color: var(--color-border-strong);
}

.table-of-contents__filter-input:focus {
    border-color: var(--color-accent);
    box-shadow: 0 0 0 3px rgb(30 122 91 / 18%);
    outline: none;
}

.table-of-contents__scroll {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding-right: var(--space-xs);
    scrollbar-width: thin;
    scrollbar-color: var(--color-text-tertiary) transparent;
}

.table-of-contents__scroll::-webkit-scrollbar {
    width: 6px;
    height: 6px;
}

.table-of-contents__scroll::-webkit-scrollbar-thumb {
    border-radius: 9999px;
    background: var(--color-text-tertiary);
}

.table-of-contents__scroll::-webkit-scrollbar-track {
    background: transparent;
}

.table-of-contents__list {
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: var(--space-xs);
    margin: 0;
    padding: 0;
}

.table-of-contents__link {
    display: block;
    width: 100%;
    overflow: hidden;
    text-align: left;
    text-overflow: ellipsis;
    white-space: nowrap;
    padding: var(--space-xs) var(--space-sm);
    border: none;
    border-radius: var(--radius-md);
    background: transparent;
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    cursor: pointer;
    transition: all var(--transition-fast);
}

.table-of-contents__link:hover {
    background: var(--color-bg-secondary);
    color: var(--color-text-primary);
}

.table-of-contents__link--sub {
    padding-left: var(--space-lg);
}

.table-of-contents__empty {
    margin: 0;
    font-size: var(--font-size-sm);
    color: var(--color-text-tertiary);
}

.table-of-contents__link.is-active {
    background: var(--color-accent-muted);
    color: var(--toc-active-color);
    font-weight: var(--font-semibold);
}

.toc-mobile {
    display: none;
}

@media (width <= 1024px) {
    .table-of-contents {
        display: none;
    }

    .toc-mobile {
        display: block;
        position: fixed;
        left: 1rem;
        bottom: 1rem;
        z-index: var(--z-sticky);
    }

    .toc-mobile__toggle {
        height: 40px;
        width: 36px;
        padding: 0;
        border-radius: var(--radius-md);
        background: var(--color-accent);
        color: #fff;
    }

    .toc-mobile__panel {
        position: absolute;
        left: 0;
        bottom: calc(100% + var(--space-sm));
        display: flex;
        flex-direction: column;
        width: 280px;
        max-height: 60vh;
        overflow: hidden;
        padding: var(--space-lg);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-lg);
        background: var(--color-surface);
        box-shadow: var(--shadow-lg);
    }
}
</style>
