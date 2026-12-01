/**
 * The lightbox stage's fit/actual-size mode: tracks the image's natural
 * size against the stage, exposes whether zooming is meaningful, and
 * owns the scrollable viewport position. The image never upscales; a
 * source smaller than the stage already renders at natural size.
 */
import { type ComputedRef, computed, onBeforeUnmount, onMounted, type Ref, ref } from 'vue';

export interface UseLightboxZoomOptions {
    stageEl: Ref<HTMLElement | null>;
    viewportEl: Ref<HTMLElement | null>;
}

export interface UseLightboxZoomApi {
    isActualSize: Ref<boolean>;
    canZoom: ComputedRef<boolean>;
    isLoading: Ref<boolean>;
    isError: Ref<boolean>;
    onImageLoad: (event: Event) => void;
    onImageError: () => void;
    toggle: () => void;
    reset: () => void;
}

export function useLightboxZoom(options: UseLightboxZoomOptions): UseLightboxZoomApi {
    const isActualSize = ref(false);
    const isLoading = ref(true);
    const isError = ref(false);
    const naturalSize = ref({ width: 0, height: 0 });
    const stageSize = ref({ width: 0, height: 0 });

    const canZoom = computed(
        () =>
            naturalSize.value.width > stageSize.value.width + 1 ||
            naturalSize.value.height > stageSize.value.height + 1,
    );

    function resetScroll(): void {
        options.viewportEl.value?.scrollTo({ top: 0, left: 0 });
    }

    function measureStage(): void {
        if (options.stageEl.value === null) {
            return;
        }

        const rect = options.stageEl.value.getBoundingClientRect();
        stageSize.value = { width: rect.width, height: rect.height };

        if (!canZoom.value) {
            isActualSize.value = false;
        }
    }

    function reset(): void {
        isLoading.value = true;
        isError.value = false;
        naturalSize.value = { width: 0, height: 0 };
        resetScroll();
    }

    function toggle(): void {
        if (!canZoom.value && !isActualSize.value) {
            return;
        }

        isActualSize.value = !isActualSize.value;
        resetScroll();
    }

    function onImageLoad(event: Event): void {
        const image = event.currentTarget;

        if (image instanceof HTMLImageElement) {
            naturalSize.value = { width: image.naturalWidth, height: image.naturalHeight };
        }

        isLoading.value = false;
        measureStage();
    }

    function onImageError(): void {
        isLoading.value = false;
        isError.value = true;
        naturalSize.value = { width: 0, height: 0 };
        isActualSize.value = false;
    }

    onMounted(() => {
        window.addEventListener('resize', measureStage);
        measureStage();
    });

    onBeforeUnmount(() => {
        window.removeEventListener('resize', measureStage);
    });

    return { isActualSize, canZoom, isLoading, isError, onImageLoad, onImageError, toggle, reset };
}
