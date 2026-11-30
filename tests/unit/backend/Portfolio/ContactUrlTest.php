<?php

declare(strict_types=1);

namespace Tests\Unit\Backend\Portfolio;

use App\Features\Portfolio\Domain\ValueObjects\ContactUrl;
use InvalidArgumentException;

describe('ContactUrl', function (): void {
    it('accepts regular URLs', function (string $url): void {
        expect((new ContactUrl($url))->toValue())->toBe($url);
    })->with([
        'https://github.com/octocat',
        'http://example.com',
    ]);

    it('accepts mailto links', function (string $url): void {
        expect((new ContactUrl($url))->toValue())->toBe($url);
    })->with([
        'mailto:hello@example.com',
        'mailto:hello@example.com?subject=Hi',
    ]);

    it('rejects a malformed mailto link', function (string $url): void {
        expect(fn () => new ContactUrl($url))->toThrow(InvalidArgumentException::class);
    })->with([
        'mailto:not-an-email',
        'mailto:',
    ]);

    it('rejects a value that is not a URL', function (): void {
        expect(fn () => new ContactUrl('not-a-url'))->toThrow(InvalidArgumentException::class);
    });
});
