import { test as base, expect, type Page } from '@playwright/test';

async function waitForHydration(page: Page): Promise<void> {
    await page.waitForFunction(() => {
        if (document.documentElement.dataset.hydrated === 'true') {
            return true;
        }

        return document.querySelector('script[data-page="app"]') === null;
    });
}

export const test = base.extend({
    page: async ({ page }, use) => {
        const goto = page.goto.bind(page);

        page.goto = async (url, options) => {
            const response = await goto(url, options);
            await waitForHydration(page);
            return response;
        };

        await use(page);
    },
});

export { expect };
