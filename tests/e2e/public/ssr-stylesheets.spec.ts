import fs from 'node:fs';
import path from 'node:path';

import { expect, test } from '@playwright/test';

const viteManifestPath = path.join(process.cwd(), 'public', 'build', 'vite-manifest.json');
const hotFilePath = path.join(process.cwd(), 'public', 'hot');

interface ManifestChunk {
    css?: string[];
    imports?: string[];
}

function componentStylesheets(component: string): string[] {
    const manifest = JSON.parse(fs.readFileSync(viteManifestPath, 'utf8')) as Record<string, ManifestChunk>;
    const files = new Set<string>();

    const visit = (key: string): void => {
        const chunk = manifest[key];

        if (chunk === undefined) {
            return;
        }

        for (const imported of chunk.imports ?? []) {
            visit(imported);
        }

        for (const stylesheet of chunk.css ?? []) {
            files.add(stylesheet);
        }
    };

    visit(`resources/js/Features/${component}.vue`);

    return [...files];
}

test.describe('public page stylesheets', () => {
    test('serves the current page component CSS in the document head', async ({ request }) => {
        expect(
            fs.existsSync(viteManifestPath),
            `Vite manifest is missing at ${viteManifestPath} — run \`make build-frontend\``,
        ).toBe(true);
        expect(
            fs.existsSync(hotFilePath),
            'The Vite dev server (public/hot) must not be running for the e2e stack',
        ).toBe(false);

        const html = await (await request.get('/')).text();
        const head = html.slice(0, html.indexOf('</head>'));
        const stylesheets = componentStylesheets('Portfolio/Public/Pages/LandingPage');
        const headStylesheets = [...head.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(
            (match) => match[1],
        );

        expect(stylesheets.length).toBeGreaterThan(0);

        for (const stylesheet of stylesheets) {
            expect(head).toContain(`/build/${stylesheet}`);
        }

        // The page chunk's CSS comes after its dependencies' CSS, the order
        // the runtime preload helper used before the links moved to the head:
        // page-level overrides of shared component rules depend on it.
        expect(headStylesheets.at(-1)).toContain(`/build/${stylesheets.at(-1)}`);
    });

    test('renders the server-side markup styled before hydration', async ({ page }) => {
        await page.route('**/build/assets/*.js', (route) => route.abort());
        await page.goto('/');

        await expect(
            page.locator('[data-server-rendered="true"]'),
            'Inertia SSR must be running for the e2e stack — `make test-e2e` starts it',
        ).toHaveCount(1);
        await expect(page.locator('.header__nav')).toHaveCSS('display', 'flex');
    });

    test('keeps the page toolbar overrides above the shared component CSS', async ({ page }) => {
        await page.goto('/projects');

        await expect(page.locator('.projects-toolbar__search')).toHaveCSS('max-width', 'none');
        await expect(page.locator('.projects-toolbar__tags')).toHaveCSS('max-width', 'none');
        await expect(page.locator('.projects-toolbar__toggle')).toHaveCSS('display', 'none');

        await page.goto('/blog');

        await expect(page.locator('.blog-toolbar__search')).toHaveCSS('max-width', 'none');
        await expect(page.locator('.blog-toolbar__tags')).toHaveCSS('max-width', 'none');
        await expect(page.locator('.blog-toolbar__toggle')).toHaveCSS('display', 'none');
    });
});
