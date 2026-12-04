<?php

declare(strict_types=1);

namespace App\Features\Settings\Infra\Requests;

use Illuminate\Foundation\Http\FormRequest;

/**
 * The Mail tab's "Send Test Email" action: a target address plus the current
 * Mail-tab values as a grouped `{ settings: { ... } }` payload. Only the five
 * mail keys are allowed; the action never persists anything.
 */
final class SendTestEmailRequest extends FormRequest
{
    private const MAIL_KEYS = [
        'mail_api_endpoint',
        'mail_api_token',
        'mail_from_address',
        'mail_from_name',
        'mail_recipient_address',
        'email_on_feedback',
    ];

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'email' => ['required', 'string', 'email', 'max:255'],
            'settings' => ['required', 'array'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator): void {
            foreach (array_keys($this->input('settings', [])) as $key) {
                if (! in_array($key, self::MAIL_KEYS, true)) {
                    $validator->errors()->add("settings.$key", "The selected settings.$key is invalid.");
                }
            }
        });
    }
}
