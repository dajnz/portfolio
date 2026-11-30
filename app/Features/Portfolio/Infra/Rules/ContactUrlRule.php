<?php

declare(strict_types=1);

namespace App\Features\Portfolio\Infra\Rules;

use App\Features\Portfolio\Domain\ValueObjects\ContactUrl;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use InvalidArgumentException;

/**
 * The `url` field of a contact: a regular URL or a `mailto:` link.
 */
final class ContactUrlRule implements ValidationRule
{
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value)) {
            $fail('validation.url')->translate();

            return;
        }

        try {
            new ContactUrl($value);
        } catch (InvalidArgumentException) {
            $fail('validation.url')->translate();
        }
    }
}
