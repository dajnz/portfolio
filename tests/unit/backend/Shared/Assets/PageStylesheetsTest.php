<?php

declare(strict_types=1);

use App\Features\Shared\Infra\Assets\PageStylesheets;

function viteManifestPath(): string
{
    return dirname(__DIR__, 4).'/Support/Fixtures/vite-manifest.json';
}

function pageStylesheets(bool $servedByDevServer = false, ?string $manifestPath = null): PageStylesheets
{
    return new PageStylesheets(
        manifestPath: $manifestPath ?? viteManifestPath(),
        servedByDevServer: $servedByDevServer,
    );
}

describe('PageStylesheets', function (): void {
    it('collects the page stylesheet and its nested static-import stylesheets in order', function (): void {
        expect(pageStylesheets()->filesFor('Portfolio/Public/Pages/LandingPage'))->toBe([
            'assets/LandingPage-test.css',
            'assets/PublicPageLayout-test.css',
            'assets/ThemeSwitch-test.css',
            'assets/createInertiaApp-test.css',
        ]);
    });

    it('skips stylesheets the page entry point already links', function (): void {
        expect(pageStylesheets()->filesFor('Portfolio/Public/Pages/LandingPage', 'resources/js/app.ts'))->toBe([
            'assets/LandingPage-test.css',
            'assets/PublicPageLayout-test.css',
            'assets/ThemeSwitch-test.css',
        ]);
    });

    it('deduplicates chunks shared by several import branches', function (): void {
        expect(pageStylesheets()->filesFor('Blog/Public/Pages/BlogIndexPage'))->toBe([
            'assets/BlogIndexPage-test.css',
            'assets/PublicPageLayout-test.css',
            'assets/ThemeSwitch-test.css',
        ]);
    });

    it('resolves directory-based page components', function (): void {
        expect(pageStylesheets()->filesFor('Backup/Admin/Pages/BackupListPage/BackupListPage'))->toBe([
            'assets/BackupListPage-test.css',
        ]);
    });

    it('returns nothing for an unknown component', function (): void {
        expect(pageStylesheets()->filesFor('Blog/Public/Pages/MissingPage'))->toBe([]);
    });

    it('returns nothing when no component is given', function (): void {
        expect(pageStylesheets()->filesFor(null))->toBe([]);
    });

    it('returns nothing when the Vite dev server serves the styles', function (): void {
        expect(pageStylesheets(servedByDevServer: true)->filesFor('Portfolio/Public/Pages/LandingPage'))->toBe([]);
    });

    it('returns nothing when the manifest is missing or malformed', function (): void {
        $malformedManifest = (string) tempnam(sys_get_temp_dir(), 'vite-manifest-');
        file_put_contents($malformedManifest, '{"broken":');

        expect(pageStylesheets(manifestPath: sys_get_temp_dir().'/missing-vite-manifest.json')
            ->filesFor('Portfolio/Public/Pages/LandingPage'))->toBe([])
            ->and(pageStylesheets(manifestPath: $malformedManifest)
                ->filesFor('Portfolio/Public/Pages/LandingPage'))->toBe([]);

        unlink($malformedManifest);
    });
});
