@php
    use Illuminate\Support\Facades\URL;
@endphp
@component('mail::message')
# {{ __('mail.backup_key_missing_title') }}

{{ __('mail.backup_key_missing_body') }}

@component('mail::button', ['url' => URL::to('/admin/backups')])
{{ __('mail.backup_key_missing_action') }}
@endcomponent

{{ __('mail.backup_key_missing_footer') }}
@endcomponent
