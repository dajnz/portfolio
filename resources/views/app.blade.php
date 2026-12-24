<!DOCTYPE html>
@php
    use App\Features\Shared\Infra\Assets\PageStylesheets;
    use App\Features\Shared\Infra\Middleware\CspNonce;
    use Illuminate\Support\Facades\App;
    use Illuminate\Support\Facades\URL;

    // Server-side SEO meta — the Blade layout renders the
    // controller-provided SeoProps during SSR; useSeoUpdater takes over on
    // client-side navigations. The meta tags carry `data-inertia` (empty
    // value) so Inertia's head manager treats them as managed and replaces
    // them with identical client-rendered elements after hydration (no
    // duplicates, per @inertiajs/core Renderer semantics).
    $seo = $page['props']['seo'] ?? null;
    $seoTitle = $seo['title'] ?? '';
    $seoDescription = $seo['description'] ?? '';
    $ogTitle = $seo['og_title'] ?? $seoTitle;
    $ogDescription = $seo['og_description'] ?? $seoDescription;
    $ogImage = $seo['og_image'] ?? '/images/og-default.png';
    $ogImageWidth = $seo['og_image_width'] ?? 1200;
    $ogImageHeight = $seo['og_image_height'] ?? 630;
    $ogUrl = $seo['og_url'] ?? null;
    $ogType = $seo['og_type'] ?? 'website';
    $canonicalUrl = $seo['canonical_url'] ?? null;
    $robots = $seo['robots'] ?? null;
    $article = $seo['article'] ?? null;
    $jsonLd = $seo['json_ld'] ?? [];
    // hreflang alternates: locale-prefixed variants of the canonical
    // (slashless) URL plus the `x-default` — derived from the shared
    // `supported_locales` prop so the tags mirror what useSeoUpdater
    // renders after client-side navigations.
    $seoAlternates = [];
    if ($canonicalUrl !== null && $canonicalUrl !== '') {
        $canonicalPath = (string) parse_url($canonicalUrl, PHP_URL_PATH);
        $canonicalBase = substr($canonicalUrl, 0, strlen($canonicalUrl) - strlen($canonicalPath));
        $localeSuffix = $canonicalPath === '' || $canonicalPath === '/' ? '' : $canonicalPath;
        foreach (($page['props']['supported_locales'] ?? []) as $alternateLocale) {
            $seoAlternates[] = [
                'hreflang' => $alternateLocale,
                'href' => rtrim($canonicalBase, '/').'/'.$alternateLocale.$localeSuffix,
            ];
        }
    }
@endphp
<html
    lang="{{ str_replace('_', '-', App::getLocale()) }}"
    class="{{ ($page['props']['theme'] ?? 'light') === 'dark' ? 'dark' : '' }}"
>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title inertia>{{ $seoTitle !== '' ? $seoTitle : config('app.name', 'Portfolio') }}</title>
    @php
        // Section favicons: the admin area gets its own set, the public
        // surface its own. The signed preview routes render public pages,
        // so they belong to the public surface. (`$request` is not in scope
        // in the Inertia SSR render — use the helper.)
        $isAdminSurface = request()->is('admin', 'admin/*') && ! request()->is('admin/preview/*');
        $faviconBase = $isAdminSurface ? 'favicon-admin' : 'favicon-public';
        $isLanding = str_ends_with((string) ($page['component'] ?? ''), 'LandingPage');
    @endphp
    <link rel="icon" href="/images/{{ $faviconBase }}.svg" type="image/svg+xml">
    <link rel="icon" href="/images/{{ $faviconBase }}-32.png" sizes="32x32" type="image/png">
    <link rel="apple-touch-icon" href="/images/{{ $faviconBase }}-180.png">
    @if (!$isAdminSurface)
        <link rel="alternate" type="application/rss+xml" href="{{ rtrim((string) config('app.url'), '/') }}/rss">
    @endif
    @if ($isLanding)
        {{-- LCP preloads: the hero's tech-stack-tiles.svg CSS background is
             the landing LCP and a background image cannot carry
             fetchpriority — preloading starts it at parse time instead of
             after the stylesheet; the hero photo preloads when the about
             row has one. --}}
        <link rel="preload" as="image" href="/images/tech-stack-tiles.svg" fetchpriority="high">
        @if (($page['props']['about']['photo'] ?? null) !== null)
            <link rel="preload" as="image" href="{{ url('/assets/'.$page['props']['about']['photo']) }}" fetchpriority="high">
        @endif
    @endif
    <script nonce="{{ App::make(CspNonce::class)->getValue() }}">
        (function () {
            var c = document.cookie.match(/(?:^|;\s*)theme=(light|dark)/);
            var t = c ? c[1] : (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
            if (t === 'dark') document.documentElement.classList.add('dark');
            document.cookie = 'theme=' + t + ';path=/;max-age=31536000;SameSite=Lax';
        })();
    </script>
    @if ($seoDescription !== '')
        <meta name="description" content="{{ $seoDescription }}" data-inertia="">
    @endif
    <meta property="og:title" content="{{ $ogTitle }}" data-inertia="">
    <meta property="og:description" content="{{ $ogDescription }}" data-inertia="">
    <meta property="og:image" content="{{ $ogImage }}" data-inertia="">
    <meta property="og:image:width" content="{{ $ogImageWidth }}" data-inertia="">
    <meta property="og:image:height" content="{{ $ogImageHeight }}" data-inertia="">
    <meta property="og:type" content="{{ $ogType }}" data-inertia="">
    <meta name="twitter:card" content="summary_large_image" data-inertia="">
    <meta name="twitter:title" content="{{ $ogTitle }}" data-inertia="">
    <meta name="twitter:description" content="{{ $ogDescription }}" data-inertia="">
    <meta name="twitter:image" content="{{ $ogImage }}" data-inertia="">
    @if ($ogUrl)
        <meta property="og:url" content="{{ $ogUrl }}" data-inertia="">
    @endif
    @if (!empty($article))
        @if (!empty($article['published_time']))
            <meta property="article:published_time" content="{{ $article['published_time'] }}" data-inertia="">
        @endif
        @if (!empty($article['author']))
            <meta property="article:author" content="{{ $article['author'] }}" data-inertia="">
        @endif
        @foreach (($article['tags'] ?? []) as $articleTag)
            <meta property="article:tag" content="{{ $articleTag }}" data-inertia="">
        @endforeach
    @endif
    @if ($canonicalUrl)
        @foreach ($seoAlternates as $seoAlternate)
            <link rel="alternate" hreflang="{{ $seoAlternate['hreflang'] }}" href="{{ $seoAlternate['href'] }}" data-inertia="">
        @endforeach
        <link rel="alternate" hreflang="x-default" href="{{ $canonicalUrl }}" data-inertia="">
        <link rel="canonical" href="{{ $canonicalUrl }}" data-inertia="">
    @endif
    @if ($robots)
        <meta name="robots" content="{{ $robots }}" data-inertia="">
    @endif
    @foreach ($jsonLd as $jsonLdBlock)
        <script type="application/ld+json" data-seo-jsonld nonce="{{ App::make(CspNonce::class)->getValue() }}">{!! json_encode($jsonLdBlock, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) !!}</script>
    @endforeach
    @inertiaHead
    @fonts
    @php($jsEntry = $isAdminSurface ? 'resources/js/admin.ts' : 'resources/js/app.ts')
    @vite([$jsEntry, 'resources/css/app.css'])
    @foreach (App::make(PageStylesheets::class)->filesFor($page['component'] ?? null, $jsEntry) as $pageStylesheet)
        <link rel="stylesheet" href="{{ URL::asset('build/'.$pageStylesheet) }}">
    @endforeach
</head>
<body>
    @inertia
</body>
</html>
