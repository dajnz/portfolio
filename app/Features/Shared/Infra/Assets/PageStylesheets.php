<?php

declare(strict_types=1);

namespace App\Features\Shared\Infra\Assets;

/**
 * Resolves the CSS files the current Inertia page needs from the Vite
 * build manifest, so the root layout can link them in the document head.
 *
 * Vite code-splits page and component styles into their own chunks;
 * `@vite` only emits the entry's static-import CSS and the rest arrives
 * with the page chunk after hydration, which paints the server-rendered
 * markup unstyled for a moment (ADR-0053).
 */
final class PageStylesheets
{
    /**
     * @var array<string, array<string, mixed>>|null
     */
    private ?array $manifest = null;

    public function __construct(
        private readonly string $manifestPath,
        private readonly bool $servedByDevServer,
    ) {
    }

    /**
     * @return list<string> CSS file paths relative to the build directory.
     */
    public function filesFor(?string $component, ?string $entryPoint = null): array
    {
        if ($this->servedByDevServer || $component === null || $component === '') {
            return [];
        }

        $entry = $this->entryKey($component);

        if ($entry === null) {
            return [];
        }

        $files = $this->stylesheetsOf($entry);

        if ($entryPoint !== null) {
            $files = array_values(array_diff($files, $this->stylesheetsOf($entryPoint)));
        }

        return $files;
    }

    private function entryKey(string $component): ?string
    {
        $base = 'resources/js/Features/'.$component;
        $separator = strrpos($component, '/');
        $lastSegment = $separator === false ? $component : substr($component, $separator + 1);

        foreach ([$base.'.vue', $base.'/'.$lastSegment.'.vue'] as $candidate) {
            if (isset($this->manifest()[$candidate])) {
                return $candidate;
            }
        }

        return null;
    }

    /**
     * @return list<string>
     */
    private function stylesheetsOf(string $key): array
    {
        $files = [];
        $visited = [];

        $this->collectStylesheets($key, $visited, $files);

        return array_keys($files);
    }

    /**
     * @param array<string, true> $visited
     * @param array<string, true> $files
     */
    private function collectStylesheets(string $key, array &$visited, array &$files): void
    {
        if (isset($visited[$key])) {
            return;
        }

        $visited[$key] = true;
        $chunk = $this->manifest()[$key] ?? null;

        if ($chunk === null) {
            return;
        }

        // Dependencies first, the chunk's own CSS last: page-level styles
        // override shared component rules at equal specificity, exactly as
        // they did when Vite injected the links while loading the chunk.
        foreach ((array) ($chunk['imports'] ?? []) as $import) {
            $this->collectStylesheets($import, $visited, $files);
        }

        foreach ((array) ($chunk['css'] ?? []) as $file) {
            $files[$file] = true;
        }
    }

    /**
     * @return array<string, array<string, mixed>>
     */
    private function manifest(): array
    {
        if ($this->manifest !== null) {
            return $this->manifest;
        }

        if (! is_file($this->manifestPath)) {
            return $this->manifest = [];
        }

        $decoded = json_decode((string) file_get_contents($this->manifestPath), true);

        return $this->manifest = is_array($decoded) ? $decoded : [];
    }
}
