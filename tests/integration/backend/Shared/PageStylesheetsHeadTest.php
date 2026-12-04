<?php

declare(strict_types=1);

use App\Features\Shared\Infra\Assets\PageStylesheets;
use Illuminate\Support\Facades\URL;

beforeEach(function (): void {
    $this->seed(\Database\Seeders\SettingsSeeder::class);

    $this->app->instance(
        PageStylesheets::class,
        new PageStylesheets(
            manifestPath: base_path('tests/Support/Fixtures/vite-manifest.json'),
            servedByDevServer: false,
        ),
    );
});

/**
 * The root layout links the CSS chunks of the current page component
 * (plus its static import graph) in the `<head>`, so the server-rendered
 * markup is painted styled on the first paint instead of waiting for the
 * page chunk to inject its stylesheets (ADR-0053).
 */
describe('Page component stylesheets in the document head', function (): void {
    it('links the landing page stylesheets in the head', function (): void {
        $body = $this->get('/')->getContent();

        expect($body)
            ->toContain('<link rel="stylesheet" href="'.URL::asset('build/assets/LandingPage-test.css').'">')
            ->toContain('<link rel="stylesheet" href="'.URL::asset('build/assets/PublicPageLayout-test.css').'">')
            ->toContain('<link rel="stylesheet" href="'.URL::asset('build/assets/ThemeSwitch-test.css').'">')
            ->not->toContain('createInertiaApp-test.css');
    });

    it('links only the current page stylesheets for nested public routes', function (): void {
        $body = $this->get('/blog')->getContent();

        expect($body)
            ->toContain(URL::asset('build/assets/BlogIndexPage-test.css'))
            ->not->toContain(URL::asset('build/assets/LandingPage-test.css'));
    });

    it('renders the page stylesheet after its dependencies and before the head closes', function (): void {
        $body = $this->get('/')->getContent();

        expect(strpos($body, 'assets/PublicPageLayout-test.css'))
            ->toBeLessThan(strpos($body, 'assets/LandingPage-test.css'))
            ->and(strpos($body, 'assets/LandingPage-test.css'))
            ->toBeLessThan(strpos($body, '</head>'));
    });
});
