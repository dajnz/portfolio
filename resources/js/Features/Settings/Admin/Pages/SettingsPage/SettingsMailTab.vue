<!-- SettingsMailTab — the Settings page Mail tab: API Connection (endpoint, token, from address/name, recipient address, the Test Connection probe and the Send Test Email action) plus the Notifications checkbox. Purely presentational — values come in as props, edits go out as `update:<field>` / `test` / `send-test-email` events. -->
<script setup lang="ts">
import AdminBaseButton from '@shared-admin/AdminBaseButton.vue';
import AdminBaseCheckbox from '@shared-admin/AdminBaseCheckbox.vue';
import AdminBaseInput from '@shared-admin/AdminBaseInput.vue';
import { useI18n } from '@shared-cross/Composables/useI18n';

const props = withDefaults(
    defineProps<{
        mail_api_endpoint: string;
        mail_api_token: string;
        mail_api_token_configured?: boolean;
        mail_from_address: string;
        mail_from_name: string;
        mail_recipient_address?: string;
        email_on_feedback: boolean;
        errors: Record<string, string>;
        is_testing: boolean;
        is_sending_test_email?: boolean;
        test_id?: string;
    }>(),
    {
        mail_api_token_configured: false,
        mail_recipient_address: '',
        is_sending_test_email: false,
        test_id: 'settings-mail-tab',
    },
);

const emit = defineEmits<{
    'update:mail_api_endpoint': [value: string];
    'update:mail_api_token': [value: string];
    'update:mail_from_address': [value: string];
    'update:mail_from_name': [value: string];
    'update:mail_recipient_address': [value: string];
    'update:email_on_feedback': [value: boolean];
    test: [];
    'send-test-email': [];
}>();

const { t } = useI18n();

function fieldError(field: string): string | null {
    return props.errors[`settings.${field}`] ?? null;
}
</script>

<template>
  <fieldset class="space-y-4">
    <legend class="text-lg font-medium text-slate-600 dark:text-slate-400">
      {{ t('admin.settings.api_connection') }}
    </legend>
    <div class="flex flex-col gap-4 sm:flex-row sm:items-start">
      <div class="flex-1">
        <AdminBaseInput
          :model-value="props.mail_api_endpoint"
          type="url"
          :label="t('admin.settings.api_endpoint')"
          :error="fieldError('mail_api_endpoint')"
          :placeholder="'https://api.notisend.ru/v1/email/messages'"
          :help="t('admin.settings.api_endpoint_hint')"
          :test_id="`${props.test_id}-api-endpoint`"
          @update:model-value="(value: string) => emit('update:mail_api_endpoint', value)"
        />
      </div>
      <AdminBaseButton
        type="button"
        variant="secondary"
        class="sm:mt-[26px]"
        :loading="props.is_testing"
        :test_id="`${props.test_id}-test-connection`"
        @click="emit('test')"
      >
        {{ t('admin.settings.test_connection') }}
      </AdminBaseButton>
    </div>
    <AdminBaseInput
      :model-value="props.mail_api_token"
      type="password"
      :label="t('admin.settings.api_token')"
      :error="fieldError('mail_api_token')"
      :placeholder="props.mail_api_token_configured ? '••••••••••••' : undefined"
      :help="props.mail_api_token_configured
        ? t('admin.settings.api_token_hint')
        : t('admin.settings.api_token_hint_empty')"
      :test_id="`${props.test_id}-api-token`"
      @update:model-value="(value: string) => emit('update:mail_api_token', value)"
    />
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <AdminBaseInput
        :model-value="props.mail_from_address"
        type="email"
        :label="t('admin.settings.from_address')"
        :error="fieldError('mail_from_address')"
        :help="t('admin.settings.from_address_hint')"
        :test_id="`${props.test_id}-from-address`"
        @update:model-value="(value: string) => emit('update:mail_from_address', value)"
      />
      <AdminBaseInput
        :model-value="props.mail_from_name"
        :label="t('admin.settings.from_name')"
        :error="fieldError('mail_from_name')"
        :test_id="`${props.test_id}-from-name`"
        @update:model-value="(value: string) => emit('update:mail_from_name', value)"
      />
    </div>
    <div class="flex flex-col gap-4 sm:flex-row sm:items-start">
      <div class="flex-1">
        <AdminBaseInput
          :model-value="props.mail_recipient_address"
          type="email"
          :label="t('admin.settings.recipient_address')"
          :help="t('admin.settings.recipient_address_hint')"
          :error="fieldError('mail_recipient_address')"
          :test_id="`${props.test_id}-recipient-address`"
          @update:model-value="(value: string) => emit('update:mail_recipient_address', value)"
        />
      </div>
      <AdminBaseButton
        type="button"
        variant="secondary"
        class="sm:mt-[26px]"
        :loading="props.is_sending_test_email"
        :test_id="`${props.test_id}-send-test-email`"
        @click="emit('send-test-email')"
      >
        {{ t('admin.settings.send_test_email') }}
      </AdminBaseButton>
    </div>
  </fieldset>

  <fieldset class="space-y-3">
    <legend class="text-lg font-medium text-slate-600 dark:text-slate-400">
      {{ t('admin.settings.notifications') }}
    </legend>
    <AdminBaseCheckbox
      :model-value="props.email_on_feedback"
      :label="t('admin.settings.email_on_feedback')"
      :test_id="`${props.test_id}-email-on-feedback`"
      @update:model-value="(value: boolean) => emit('update:email_on_feedback', value)"
    />
  </fieldset>
</template>
