<script setup lang="ts">
import { Icon } from '@iconify/vue';
import type { DetailScreenshotView } from '@projects/Public/Composables/useProjectDetailPage';
import ProjectLightbox from '@projects-public/ProjectLightbox/ProjectLightbox.vue';
import AdminBaseButton from '@shared-admin/AdminBaseButton.vue';
import AdminBaseCard from '@shared-admin/AdminBaseCard.vue';
import AdminBaseInput from '@shared-admin/AdminBaseInput.vue';
import AdminBaseTextarea from '@shared-admin/AdminBaseTextarea.vue';
import DropzoneUpload, { type UploadedFile } from '@shared-admin/DropzoneUpload.vue';
import SortableList from '@shared-cross/Components/SortableList/SortableList.vue';
import { useI18n } from '@shared-cross/Composables/useI18n';
import { useJsonApi } from '@shared-cross/Composables/useJsonApi';
import { useReorder } from '@shared-cross/Composables/useReorder';
import { useToast } from '@shared-cross/Composables/useToast';
import { SUPPORTED_LOCALES } from '@shared-cross/Stores/localeStore';
import { randomUuid } from '@shared-cross/Utils/randomUuid';
import { computed, ref, watch } from 'vue';

// A type alias (not an interface) — SortableList's `modelValue` is
// `Record<string, unknown>[]` and type aliases receive the implicit
// index signature interfaces lack.
export type ScreenshotRow = {
    uid: string;
    id?: number;
    image: string | null;
    title: Record<string, string>;
    description: Record<string, string>;
};

const props = withDefaults(
    defineProps<{
        screenshots: ScreenshotRow[];
        locale: string;
        errors?: Record<string, string>;
        disabled: boolean;
        test_id?: string;
    }>(),
    {
        errors: () => ({}),
        test_id: 'project-media-section',
    },
);

const emit = defineEmits<{
    'update:screenshots': [rows: ScreenshotRow[]];
}>();

const { t } = useI18n();
const toast = useToast();
const { post: jsonPost } = useJsonApi();
const { move, canMoveUp, canMoveDown } = useReorder();

const isUploading = ref(false);
const previewOpen = ref(false);
const previewImage = ref<DetailScreenshotView | null>(null);
const previewTrigger = ref<HTMLElement | null>(null);
const previewImages = computed(() => (previewImage.value === null ? [] : [previewImage.value]));

// Collapsed-by-default screenshots: the
// expanded-uid set; a drag-end click must not toggle a row, so header
// clicks are suppressed briefly after a drag starts.
const expandedScreenshots = ref<Set<string>>(new Set());
let suppressScreenshotHeaderClickUntil = 0;

function previewFileFor(image: string | null): UploadedFile | null {
    if (image === null) {
        return null;
    }

    return {
        file_path: image,
        file_name: image.split('/').pop() ?? image,
    };
}

function imageError(index: number): string | null {
    return props.errors[`screenshots.${index}.image`] ?? null;
}

watch(
    () => props.errors,
    (errors) => {
        const indexes = Object.keys(errors)
            .map((key) => key.match(/^screenshots\.(\d+)\./)?.[1])
            .filter((index): index is string => index !== undefined);

        if (indexes.length === 0) {
            return;
        }

        const next = new Set(expandedScreenshots.value);

        for (const index of indexes) {
            const row = props.screenshots[Number(index)];

            if (row !== undefined) {
                next.add(row.uid);
            }
        }

        expandedScreenshots.value = next;
    },
);

async function uploadImage(file: File, entityType: string): Promise<string | null> {
    try {
        const body = new FormData();
        body.append('file', file);
        body.append('entity_type', entityType);

        const data = await jsonPost<{ data: { path: string; name: string } }>('/api/upload', {
            formData: body,
        });

        return data.data.path;
    } catch {
        toast.show(t('admin.toasts.upload_failed'), { variant: 'error' });

        return null;
    }
}

async function uploadScreenshot(row: ScreenshotRow, file: File): Promise<void> {
    const path = await uploadImage(file, 'projects');

    if (path === null) {
        return;
    }

    setScreenshotImage(row, path);
}

function onPreviewClick(row: ScreenshotRow, event: MouseEvent): void {
    if (row.image === null || !(event.currentTarget instanceof HTMLElement)) {
        return;
    }

    const title = screenshotLabel(row);
    previewImage.value = {
        id: row.id ?? 0,
        image_url: `/assets/${row.image}`,
        alt_text: title,
        title,
        description: '',
    };
    previewTrigger.value = event.currentTarget;
    previewOpen.value = true;
}

function setScreenshotImage(row: ScreenshotRow, path: string | null): void {
    emit(
        'update:screenshots',
        props.screenshots.map((item) => (item.uid === row.uid ? { ...item, image: path } : item)),
    );
}

function setScreenshotTitle(row: ScreenshotRow, value: string): void {
    updateScreenshotRow(row, { title: { ...row.title, [props.locale]: value } });
}

function setScreenshotDescription(row: ScreenshotRow, value: string): void {
    updateScreenshotRow(row, { description: { ...row.description, [props.locale]: value } });
}

function updateScreenshotRow(row: ScreenshotRow, patch: Partial<ScreenshotRow>): void {
    emit(
        'update:screenshots',
        props.screenshots.map((item) => (item.uid === row.uid ? { ...item, ...patch } : item)),
    );
}

function addScreenshot(): void {
    const row = {
        uid: randomUuid(),
        image: null,
        title: emptyLocaleMap(),
        description: emptyLocaleMap(),
    };

    emit('update:screenshots', [...props.screenshots, row]);

    // A fresh screenshot opens expanded; the existing ones stay
    // collapsed by default.
    expandedScreenshots.value = new Set(expandedScreenshots.value).add(row.uid);
}

function removeScreenshot(index: number): void {
    emit(
        'update:screenshots',
        props.screenshots.filter((_, rowIndex) => rowIndex !== index),
    );
}

// Keyboard alternative to drag reordering.
function moveScreenshot(index: number, direction: -1 | 1): void {
    const next = move(props.screenshots, index, direction);

    if (next === null) {
        return;
    }

    emit('update:screenshots', next);
}

function screenshotLabel(row: ScreenshotRow): string {
    const title = row.title[props.locale]?.trim();

    return title !== undefined && title !== '' ? title : t('admin.projects.screenshot_untitled');
}

function emptyLocaleMap(): Record<string, string> {
    return Object.fromEntries(SUPPORTED_LOCALES.map((code) => [code, '']));
}

function isScreenshotExpanded(uid: string): boolean {
    return expandedScreenshots.value.has(uid);
}

function expandScreenshot(uid: string): void {
    expandedScreenshots.value = new Set(expandedScreenshots.value).add(uid);
}

function collapseScreenshot(uid: string): void {
    const next = new Set(expandedScreenshots.value);
    next.delete(uid);
    expandedScreenshots.value = next;
}

function expandAllScreenshots(): void {
    expandedScreenshots.value = new Set(props.screenshots.map((row) => row.uid));
}

function collapseAllScreenshots(): void {
    expandedScreenshots.value = new Set();
}

// A drag ends with a click on the drop point — a click straight after a
// drag must not collapse the row under the mouse. The 150 ms window
// covers the dragstart→mouseup gap.
function onScreenshotDragStart(): void {
    suppressScreenshotHeaderClickUntil = Date.now() + 150;
}

function onScreenshotHeaderClick(uid: string): void {
    if (Date.now() < suppressScreenshotHeaderClickUntil) {
        return;
    }

    collapseScreenshot(uid);
}
</script>

<template>
  <AdminBaseCard :test_id="`${props.test_id}-section-media`">
    <h2 class="mb-4 text-lg font-medium text-slate-600 dark:text-slate-400">
      {{ t('admin.projects.media') }}
    </h2>
    <div class="space-y-4">
      <!-- Screenshots gallery — reorderable via SortableList,
           collapsed by default with per-row expand on click and
           the sticky expand/collapse-all header. -->
      <div :data-testid="`${props.test_id}-screenshots`">
        <div
          class="sticky top-[130px] z-30 mb-1.5 flex items-center justify-between bg-white py-1 dark:bg-surface-dark-secondary"
          :data-testid="`${props.test_id}-screenshots-header`"
        >
          <span class="text-sm font-semibold text-slate-700 dark:text-slate-200">
            {{ t('admin.projects.screenshots') }}
          </span>
          <div class="flex items-center gap-1">
            <AdminBaseButton
              type="button"
              variant="ghost"
              size="sm"
              :disabled="props.disabled"
              :test_id="`${props.test_id}-expand-all`"
              @click="expandAllScreenshots"
            >
              {{ t('admin.projects.expand_all') }}
            </AdminBaseButton>
            <AdminBaseButton
              type="button"
              variant="ghost"
              size="sm"
              :disabled="props.disabled"
              :test_id="`${props.test_id}-collapse-all`"
              @click="collapseAllScreenshots"
            >
              {{ t('admin.projects.collapse_all') }}
            </AdminBaseButton>
          </div>
        </div>
        <SortableList
          :model-value="props.screenshots"
          item_key="uid"
          handle=".screenshot-handle"
          :disabled="props.disabled"
          :classes="{
            container: 'space-y-3',
          }"
          :test_id="`${props.test_id}-screenshots-sortable`"
          @update:model-value="(rows) => emit('update:screenshots', rows as unknown as ScreenshotRow[])"
          @drag-start="onScreenshotDragStart"
        >
          <template #default="{ item, index }">
            <div
              class="rounded-xl border border-slate-200 dark:border-slate-700"
              :data-testid="`${props.test_id}-screenshot-${index}`"
            >
              <!-- Compact row — a click (except on the drag knob
                   or the delete button) expands the screenshot -->
              <div
                v-if="!isScreenshotExpanded((item as unknown as ScreenshotRow).uid)"
                class="flex cursor-pointer items-center gap-3 p-3"
                :data-testid="`${props.test_id}-screenshot-${index}-collapsed`"
                @click="expandScreenshot((item as unknown as ScreenshotRow).uid)"
              >
                <span
                  class="screenshot-handle hidden cursor-grab text-sm text-slate-300 sm:block dark:text-slate-600"
                  aria-hidden="true"
                  @click.stop
                >
                  ⠿
                </span>
                <img
                  v-if="(item as unknown as ScreenshotRow).image !== null"
                  :src="`/assets/${(item as unknown as ScreenshotRow).image}`"
                  alt=""
                  class="h-10 w-16 rounded-md border border-slate-200 object-cover dark:border-slate-700"
                >
                <span
                  v-else
                  class="inline-flex h-10 w-16 items-center justify-center rounded-md border border-dashed border-slate-200 text-slate-300 dark:border-slate-700 dark:text-slate-600"
                  aria-hidden="true"
                >
                  <Icon
                    icon="heroicons:photo"
                    class="h-5 w-5"
                  />
                </span>
                <span
                  class="flex-1 truncate text-sm font-medium text-slate-700 dark:text-slate-200"
                  :data-testid="`${props.test_id}-screenshot-${index}-compact-title`"
                >
                  {{
                    (item as unknown as ScreenshotRow).title[props.locale]?.trim() !== ''
                      ? (item as unknown as ScreenshotRow).title[props.locale]
                      : t('admin.projects.screenshot_untitled')
                  }}
                </span>
                <span
                  class="flex shrink-0 items-center gap-1"
                  @click.stop
                >
                  <AdminBaseButton
                    variant="icon-only"
                    icon="heroicons:eye"
                    :disabled="props.disabled || (item as unknown as ScreenshotRow).image === null"
                    :aria-disabled="props.disabled || (item as unknown as ScreenshotRow).image === null"
                    :aria-label="t('admin.projects.preview_screenshot')"
                    :test_id="`${props.test_id}-screenshot-${index}-preview`"
                    @click="onPreviewClick(item as unknown as ScreenshotRow, $event)"
                  />
                  <AdminBaseButton
                    variant="icon-only"
                    icon="heroicons:chevron-up"
                    :disabled="props.disabled || !canMoveUp(index)"
                    :aria-disabled="props.disabled || !canMoveUp(index)"
                    :aria-label="t('common.move_item_up', { item_name: screenshotLabel(item as unknown as ScreenshotRow) })"
                    :test_id="`${props.test_id}-screenshot-${index}-move-up`"
                    @click="moveScreenshot(index, -1)"
                  />
                  <AdminBaseButton
                    variant="icon-only"
                    icon="heroicons:chevron-down"
                    :disabled="props.disabled || !canMoveDown(index, props.screenshots.length)"
                    :aria-disabled="props.disabled || !canMoveDown(index, props.screenshots.length)"
                    :aria-label="t('common.move_item_down', { item_name: screenshotLabel(item as unknown as ScreenshotRow) })"
                    :test_id="`${props.test_id}-screenshot-${index}-move-down`"
                    @click="moveScreenshot(index, 1)"
                  />
                </span>
                <button
                  type="button"
                  class="select-none inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-danger-50 hover:text-danger-600 dark:hover:bg-danger-950 dark:hover:text-danger-400"
                  :aria-label="t('admin.projects.remove_screenshot')"
                  :data-testid="`${props.test_id}-screenshot-${index}-remove`"
                  @click.stop="removeScreenshot(index)"
                >
                  <svg
                    class="icon icon--sm"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <line
                      x1="18"
                      y1="6"
                      x2="6"
                      y2="18"
                    />
                    <line
                      x1="6"
                      y1="6"
                      x2="18"
                      y2="18"
                    />
                  </svg>
                </button>
              </div>
              <!-- Expanded — a small header row collapses the
                   screenshot on click; the delete button lives in
                   this header, aligned right. -->
              <div v-else>
                <div
                  class="flex cursor-pointer items-center gap-2 border-b border-slate-100 px-3 py-1.5 dark:border-slate-700"
                  :data-testid="`${props.test_id}-screenshot-${index}-expanded`"
                  @click="onScreenshotHeaderClick((item as unknown as ScreenshotRow).uid)"
                >
                  <span
                    class="screenshot-handle hidden cursor-grab text-sm text-slate-300 sm:block dark:text-slate-600"
                    aria-hidden="true"
                    @click.stop
                  >
                    ⠿
                  </span>
                  <span class="flex-1 text-xs text-slate-400 dark:text-slate-500">
                    {{ t('admin.projects.click_to_collapse') }}
                  </span>
                  <span
                    class="flex shrink-0 items-center gap-1"
                    @click.stop
                  >
                    <AdminBaseButton
                      variant="icon-only"
                      icon="heroicons:chevron-up"
                      :disabled="props.disabled || index === 0"
                      :aria-disabled="props.disabled || index === 0"
                      :aria-label="t('common.move_item_up', { item_name: screenshotLabel(item as unknown as ScreenshotRow) })"
                      :test_id="`${props.test_id}-screenshot-${index}-move-up-expanded`"
                      @click="moveScreenshot(index, -1)"
                    />
                    <AdminBaseButton
                      variant="icon-only"
                      icon="heroicons:chevron-down"
                      :disabled="props.disabled || index === props.screenshots.length - 1"
                      :aria-disabled="props.disabled || index === props.screenshots.length - 1"
                      :aria-label="t('common.move_item_down', { item_name: screenshotLabel(item as unknown as ScreenshotRow) })"
                      :test_id="`${props.test_id}-screenshot-${index}-move-down-expanded`"
                      @click="moveScreenshot(index, 1)"
                    />
                  </span>
                  <button
                    type="button"
                    class="select-none inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-danger-50 hover:text-danger-600 dark:hover:bg-danger-950 dark:hover:text-danger-400"
                    :aria-label="t('admin.projects.remove_screenshot')"
                    :data-testid="`${props.test_id}-screenshot-${index}-remove-expanded`"
                    @click.stop="removeScreenshot(index)"
                  >
                    <svg
                      class="icon icon--sm"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <line
                        x1="18"
                        y1="6"
                        x2="6"
                        y2="18"
                      />
                      <line
                        x1="6"
                        y1="6"
                        x2="18"
                        y2="18"
                      />
                    </svg>
                  </button>
                </div>
                <div class="flex items-start gap-3 p-4">
                  <div class="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
                    <div class="sm:col-span-2">
                      <DropzoneUpload
                        :model-value="previewFileFor((item as unknown as ScreenshotRow).image)"
                        :label="t('admin.projects.screenshot_image')"
                        accept="image/*"
                        :error="imageError(index)"
                        :is_loading="isUploading"
                        :test_id="`${props.test_id}-screenshot-${index}-dropzone`"
                        @update:model-value="
                          setScreenshotImage(
                            item as unknown as ScreenshotRow,
                            $event?.file_path ?? null,
                          )
                        "
                        @upload="uploadScreenshot(item as unknown as ScreenshotRow, $event)"
                      >
                        <div
                          v-if="(item as unknown as ScreenshotRow).image !== null"
                          class="flex justify-center"
                        >
                          <AdminBaseButton
                            type="button"
                            variant="secondary"
                            size="sm"
                            icon="heroicons:eye"
                            icon_position="left"
                            :test_id="`${props.test_id}-screenshot-${index}-preview-expanded`"
                            @click="onPreviewClick(item as unknown as ScreenshotRow, $event)"
                          >
                            {{ t('admin.projects.preview_screenshot') }}
                          </AdminBaseButton>
                        </div>
                      </DropzoneUpload>
                    </div>
                    <div class="sm:col-span-2">
                      <AdminBaseInput
                        :model-value="(item as unknown as ScreenshotRow).title[props.locale] ?? ''"
                        :label="`${t('common.title')} [${props.locale}]`"
                        :disabled="props.disabled"
                        :maxlength="500"
                        :test_id="`${props.test_id}-screenshot-${index}-title-${props.locale}`"
                        @update:model-value="
                          setScreenshotTitle(item as unknown as ScreenshotRow, $event)
                        "
                      />
                    </div>
                    <div class="sm:col-span-2">
                      <AdminBaseTextarea
                        :model-value="(item as unknown as ScreenshotRow).description[props.locale] ?? ''"
                        :label="`${t('common.description')} [${props.locale}]`"
                        :disabled="props.disabled"
                        :maxlength="500"
                        :rows="2"
                        :test_id="`${props.test_id}-screenshot-${index}-description-${props.locale}`"
                        @update:model-value="
                          setScreenshotDescription(item as unknown as ScreenshotRow, $event)
                        "
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </template>
        </SortableList>
        <AdminBaseButton
          type="button"
          variant="secondary"
          size="sm"
          icon="heroicons:plus"
          icon_position="left"
          :disabled="props.disabled"
          :test_id="`${props.test_id}-add-screenshot`"
          class="mt-3"
          @click="addScreenshot"
        >
          {{ t('admin.projects.add_screenshot') }}
        </AdminBaseButton>
        <div class="mt-2 space-y-1 text-xs text-slate-400 dark:text-slate-500">
          <p>{{ t('admin.projects.screenshots_size_hint') }}</p>
          <p>{{ t('admin.projects.screenshots_cover_hint') }}</p>
        </div>
      </div>
    </div>
  </AdminBaseCard>

  <ProjectLightbox
    v-if="previewImage !== null"
    v-model="previewOpen"
    :images="previewImages"
    :start_index="0"
    :return_focus_el="previewTrigger"
    test_id="project-media-section-preview"
  />
</template>
