<?php

declare(strict_types=1);

namespace App\Features\Portfolio\Domain\ValueObjects;

use InvalidArgumentException;

/**
 * A contact link url (`contacts.url`): a regular URL or a `mailto:` link.
 * The scheme invariant lives here, not in the consuming entity.
 */
final readonly class ContactUrl
{
    private const MAILTO_SCHEME = 'mailto:';

    public function __construct(
        private string $value,
    ) {
        $this->assertValid($value);
    }

    public function toValue(): string
    {
        return $this->value;
    }

    private function assertValid(string $value): void
    {
        if (stripos($value, self::MAILTO_SCHEME) === 0) {
            $this->assertValidMailto($value);

            return;
        }

        if (filter_var($value, FILTER_VALIDATE_URL) === false) {
            throw new InvalidArgumentException("Contact url must be a valid URL, got \"{$value}\".");
        }
    }

    private function assertValidMailto(string $value): void
    {
        $address = explode('?', substr($value, strlen(self::MAILTO_SCHEME)), 2)[0];

        if (filter_var($address, FILTER_VALIDATE_EMAIL) === false) {
            throw new InvalidArgumentException(
                "Contact url must contain a valid mailto address, got \"{$value}\"."
            );
        }
    }
}
