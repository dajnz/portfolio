let suppressed = false;

/**
 * Runs a same-page Inertia visit without tripping the unsaved-changes
 * prompt. The callback must start the visit synchronously — Inertia fires
 * its `before` event inside `visit()`.
 */
export function withoutNavigationPrompt(visit: () => void): void {
    suppressed = true;

    try {
        visit();
    } finally {
        suppressed = false;
    }
}

export function isNavigationPromptSuppressed(): boolean {
    return suppressed;
}
