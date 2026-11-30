import { createPinia, setActivePinia } from 'pinia';
import { nextTick, reactive } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { onMock } = vi.hoisted(() => ({
    onMock: vi.fn(() => vi.fn()),
}));

vi.mock('@inertiajs/vue3', () => ({
    router: { on: onMock },
}));

import { useUnsavedChanges, type UnsavedChangesGuard } from '@shared-cross/Composables/useUnsavedChanges';
import {
    isNavigationPromptSuppressed,
    withoutNavigationPrompt,
} from '@shared-cross/Utils/navigationPrompt';

function beforeGuard(): (event: { preventDefault: () => void }) => void {
    const calls = onMock.mock.calls as unknown as Array<
        [string, (event: { preventDefault: () => void }) => void]
    >;
    const call = calls.find(([type]) => type === 'before');

    return call?.[1] ?? (() => {});
}

describe('useUnsavedChanges', () => {
    let guards: UnsavedChangesGuard[] = [];

    beforeEach(() => {
        setActivePinia(createPinia());
        onMock.mockClear();
        guards = [];
        // happy-dom implements no window.confirm — the real browser dialog
        // is replaced by a controllable stub.
        window.confirm = vi.fn(() => true);
    });

    afterEach(() => {
        for (const guard of guards) {
            guard.clear();
        }
        vi.restoreAllMocks();
    });

    function track(form: Record<string, unknown>): UnsavedChangesGuard {
        const guard = useUnsavedChanges(form, { title: 'Draft', meta: { tags: ['vue'] } });
        guards.push(guard);

        return guard;
    }

    it('starts clean when the form matches the initial values', () => {
        const form = reactive({ title: 'Draft', meta: { tags: ['vue'] } });
        const guard = track(form);

        expect(guard.isDirty.value).toBe(false);
    });

    it('tracks changes with a deep comparison', async () => {
        const form = reactive({ title: 'Draft', meta: { tags: ['vue'] } });
        const guard = track(form);

        form.title = 'Changed';
        await nextTick();
        expect(guard.isDirty.value).toBe(true);

        form.meta.tags.push('inertia');
        await nextTick();
        expect(guard.isDirty.value).toBe(true);

        form.title = 'Draft';
        form.meta.tags.pop();
        await nextTick();
        expect(guard.isDirty.value).toBe(false);
    });

    it('rebase() re-baselines the comparison and clears the dirty state', async () => {
        const form = reactive({ general: 'a', mail: 'b' });
        const guard = track(form);

        form.general = 'changed';
        await nextTick();
        expect(guard.isDirty.value).toBe(true);

        guard.rebase({ general: 'changed', mail: 'b' });

        expect(guard.isDirty.value).toBe(false);

        form.mail = 'edited';
        await nextTick();
        expect(guard.isDirty.value).toBe(true);
    });

    it('prompts through beforeunload only when dirty', async () => {
        const form = reactive({ title: 'Draft', meta: { tags: ['vue'] } });
        track(form);

        const cleanEvent = new Event('beforeunload', { cancelable: true });
        const cleanPreventDefault = vi.spyOn(cleanEvent, 'preventDefault');
        window.dispatchEvent(cleanEvent);
        expect(cleanPreventDefault).not.toHaveBeenCalled();

        form.title = 'Changed';
        await nextTick();

        const dirtyEvent = new Event('beforeunload', { cancelable: true });
        const dirtyPreventDefault = vi.spyOn(dirtyEvent, 'preventDefault');
        window.dispatchEvent(dirtyEvent);
        expect(dirtyPreventDefault).toHaveBeenCalledOnce();
    });

    it('blocks Inertia navigation with the confirm prompt when dirty', async () => {
        const form = reactive({ title: 'Draft', meta: { tags: ['vue'] } });
        track(form);

        const confirmMock = vi.spyOn(window, 'confirm').mockReturnValue(false);
        form.title = 'Changed';
        await nextTick();

        const event = { preventDefault: vi.fn() };
        beforeGuard()(event);

        expect(confirmMock).toHaveBeenCalledOnce();
        expect(event.preventDefault).toHaveBeenCalledOnce();
    });

    it('allows navigation when the user confirms', async () => {
        const form = reactive({ title: 'Draft', meta: { tags: ['vue'] } });
        track(form);

        const confirmMock = vi.spyOn(window, 'confirm').mockReturnValue(true);
        form.title = 'Changed';
        await nextTick();

        const event = { preventDefault: vi.fn() };
        beforeGuard()(event);

        expect(confirmMock).toHaveBeenCalledOnce();
        expect(event.preventDefault).not.toHaveBeenCalled();
    });

    it('skips the Inertia prompt for a visit wrapped in withoutNavigationPrompt', async () => {
        const form = reactive({ title: 'Draft' });
        track(form);
        form.title = 'Changed';
        await nextTick();

        const confirmMock = vi.spyOn(window, 'confirm');
        const event = { preventDefault: vi.fn() };

        withoutNavigationPrompt(() => beforeGuard()(event));

        expect(confirmMock).not.toHaveBeenCalled();
        expect(event.preventDefault).not.toHaveBeenCalled();
        expect(isNavigationPromptSuppressed()).toBe(false);
    });

    it('restores the prompt after the suppressed visit', async () => {
        const form = reactive({ title: 'Draft' });
        track(form);
        form.title = 'Changed';
        await nextTick();

        withoutNavigationPrompt(() => {});

        const confirmMock = vi.spyOn(window, 'confirm').mockReturnValue(false);
        const event = { preventDefault: vi.fn() };

        beforeGuard()(event);

        expect(confirmMock).toHaveBeenCalledOnce();
        expect(event.preventDefault).toHaveBeenCalledOnce();
    });

    it('never prompts when the form is clean', () => {
        const form = reactive({ title: 'Draft', meta: { tags: ['vue'] } });
        track(form);

        const confirmMock = vi.spyOn(window, 'confirm');

        beforeGuard()({ preventDefault: vi.fn() });

        expect(confirmMock).not.toHaveBeenCalled();
    });

    it('clear() removes both guards', async () => {
        const form = reactive({ title: 'Draft', meta: { tags: ['vue'] } });
        const guard = track(form);

        form.title = 'Changed';
        await nextTick();
        expect(guard.isDirty.value).toBe(true);

        guard.clear();

        const event = new Event('beforeunload', { cancelable: true });
        const preventDefault = vi.spyOn(event, 'preventDefault');
        window.dispatchEvent(event);
        expect(preventDefault).not.toHaveBeenCalled();

        const confirmMock = vi.spyOn(window, 'confirm');
        beforeGuard()({ preventDefault: vi.fn() });
        expect(confirmMock).not.toHaveBeenCalled();
        expect(guard.isDirty.value).toBe(false);
    });
});
