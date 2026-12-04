<?php

declare(strict_types=1);

namespace App\Features\Shared\Infra\Middleware;

use App\Features\Auth\Domain\Entities\Admin;
use App\Features\Auth\Infra\Mappers\AdminMapper;
use App\Features\Auth\Infra\Models\AdminModel;
use App\Features\Settings\Domain\Enums\FeatureFlagName;
use App\Features\Settings\Domain\Enums\SettingName;
use App\Features\Settings\Domain\RepositoryInterfaces\FeatureFlagRepositoryInterface;
use App\Features\Settings\Domain\RepositoryInterfaces\SettingRepositoryInterface;
use App\Features\Shared\Domain\RepositoryInterfaces\AboutInfoReadRepositoryInterface;
use App\Features\Shared\Domain\RepositoryInterfaces\ContactReadRepositoryInterface;
use App\Features\Shared\App\Services\PublicationTimeZoneResolver;
use App\Features\Shared\Infra\Services\ActiveLocaleService;
use App\Features\Shared\Infra\Services\AppVersion;
use App\Features\Shared\Infra\Services\PublicPageCache;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Lang;
use Inertia\Middleware;
use Throwable;

/**
 * Inertia shared props. Runs after the `locale` / `locale.path` / `theme`
 * middlewares in the `web` group and reads their resolved values from the
 * request attributes. DB-backed props (feature flags, settings) degrade to
 * their defaults when the tables are unavailable.
 */
final class HandleInertiaRequests extends Middleware
{
    /**
     * Must match `build.manifest` in `vite.config.ts` and
     * `AppServiceProvider::VITE_MANIFEST_FILENAME`.
     */
    private const VITE_MANIFEST_PATH = 'build/vite-manifest.json';

    public function __construct(
        private readonly AdminMapper $adminMapper,
        private readonly SettingRepositoryInterface $settings,
        private readonly FeatureFlagRepositoryInterface $flags,
        private readonly AboutInfoReadRepositoryInterface $aboutInfo,
        private readonly ContactReadRepositoryInterface $contacts,
        private readonly ActiveLocaleService $locales,
        private readonly AppVersion $appVersion,
        private readonly PublicationTimeZoneResolver $publicationTimeZone,
        private readonly PublicPageCache $cache,
    ) {
    }

    /**
     * The Inertia base middleware hashes `build/manifest.json` directly;
     * this project names its Vite manifest after the tool that emits it
     * (ADR-0053), so the default computation has to be mirrored here.
     */
    public function version(Request $request): ?string
    {
        if (Config::get('app.asset_url')) {
            return hash('xxh128', (string) Config::get('app.asset_url'));
        }

        $manifest = App::publicPath(self::VITE_MANIFEST_PATH);

        return is_file($manifest) ? (string) hash_file('xxh128', $manifest) : null;
    }

    public function share(Request $request): array
    {
        $locale = App::getLocale();

        // Every DB-backed shared prop below is content, not request state, so
        // it is cached under the public page cache version token: an admin
        // mutation flushes it together with the page props.
        $content = $this->cache->remember(
            'shared:'.$locale,
            fn (): array => $this->contentProps($locale),
        );

        $shared = array_merge(parent::share($request), [
            'locale' => $locale,
            'about_timezone' => $content['about_timezone'],
            // Only active locales (the `supported_locales` setting) are shown
            // in the language selector and per-locale editing tabs; disabled
            // locales are neither editable nor deleted.
            'supported_locales' => $content['supported_locales'],
            'theme' => $request->attributes->get('theme', 'light'),
            'auth' => [
                'user' => $this->adminUser(),
            ],
            'flash' => [
                'success' => $request->session()->get('success'),
                'error' => $request->session()->get('error'),
            ],
            'notification' => $request->session()->get('notification'),
            'cspNonce' => App::bound(CspNonce::class) ? App::make(CspNonce::class)->getValue() : '',
            'featureFlags' => $content['feature_flags'],
            'copyright' => [
                'owner_name' => $content['owner_name'],
            ],
            'console_greeting' => $content['console_greeting'],
            'settings' => [
                'locale' => $request->attributes->get('locale', App::getLocale()),
                'theme' => $request->attributes->get('theme', 'light'),
                'items_per_page' => $content['items_per_page'],
            ],
            'request_id' => $request->attributes->get('request_id'),
        ]);

        if (Auth::check()) {
            $shared['version'] = $this->appVersion->value();
        }

        return $shared;
    }

    /**
     * @return array{
     *     owner_name: string,
     *     about_timezone: string,
     *     supported_locales: string[],
     *     feature_flags: array<string, bool>,
     *     console_greeting: array<string, mixed>,
     *     items_per_page: mixed,
     * }
     */
    private function contentProps(string $locale): array
    {
        $ownerName = $this->aboutInfo->findSiteName($locale);

        return [
            'owner_name' => $ownerName,
            'about_timezone' => $this->publicationTimeZone->resolve(),
            'supported_locales' => $this->locales->activeLocales(),
            'feature_flags' => $this->featureFlags(),
            'console_greeting' => $this->consoleGreeting($locale, $ownerName),
            'items_per_page' => $this->settings->value(SettingName::ItemsPerPage, Config::get('portfolio.items_per_page', 12)),
        ];
    }

    private function adminUser(): ?array
    {
        $model = Auth::user();

        if (! $model instanceof AdminModel) {
            return null;
        }

        /** @var Admin $admin */
        $admin = $this->adminMapper->toEntity($model);
        $timedOtp = $admin->toTimedOtp();

        return [
            'id' => $admin->toId(),
            'name' => $admin->toName(),
            'email' => $admin->toEmail(),
            'login' => $admin->toLogin(),
            'github_linked' => $admin->isGithubLinked(),
            'totp_enabled' => $timedOtp->isEnabled(),
            'is_oauth_primary' => $admin->isOauthPrimary(),
        ];
    }

    /**
     * @return array<string, bool>
     */
    private function featureFlags(): array
    {
        try {
            $flags = [];
            foreach ($this->flags->findAll() as $flag) {
                $flags[$flag->toName()] = $flag->toEnabled();
            }

            foreach (FeatureFlagName::cases() as $name) {
                $flags[$name->value] ??= false;
            }

            return $flags;
        } catch (Throwable) {
            return [];
        }
    }

    /**
     * The console greeting rendered by the public layout on every public
     * page: localized greeting text plus the locale-resolved owner
     * name/title and the contacts as label/value pairs.
     *
     * @return array{
     *     greeting: string,
     *     name: string,
     *     position: string,
     *     contacts: array<int, array{label: string, value: string}>,
     * }
     */
    private function consoleGreeting(string $locale, string $ownerName): array
    {
        return [
            'greeting' => Lang::string('landing.console_greeting'),
            'name' => $ownerName,
            'position' => $this->aboutInfo->findSiteTitle($locale),
            'contacts' => array_map(
                static fn (array $contact): array => [
                    'label' => $contact['name'],
                    'value' => $contact['value'],
                ],
                $this->contacts->findAll($locale),
            ),
        ];
    }
}
