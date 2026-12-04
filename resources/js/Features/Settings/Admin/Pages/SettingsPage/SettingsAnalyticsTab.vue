<!-- SettingsAnalyticsTab — the Settings page Analytics tab: the report email toggle. The notification recipient is configured on the Mail tab. Purely presentational — values come in as props, edits go out as `update:analytics_email_enabled` events. -->
<script setup lang="ts">
import AdminBaseCheckbox from '@shared-admin/AdminBaseCheckbox.vue';
import { useI18n } from '@shared-cross/Composables/useI18n';

const props = withDefaults(
    defineProps<{
        analytics_email_enabled: boolean;
        test_id?: string;
    }>(),
    {
        test_id: 'settings-analytics-tab',
    },
);

const emit = defineEmits<{
    'update:analytics_email_enabled': [value: boolean];
}>();

const { t } = useI18n();
</script>

<template>
  <fieldset class="space-y-4">
    <legend class="text-lg font-medium text-slate-600 dark:text-slate-400">
      {{ t('admin.settings.reports') }}
    </legend>
    <div>
      <AdminBaseCheckbox
        :model-value="props.analytics_email_enabled"
        :label="t('admin.settings.email_reports')"
        :test_id="`${props.test_id}-email-reports`"
        @update:model-value="(value) => emit('update:analytics_email_enabled', value)"
      />
      <p class="mt-1.5 text-xs text-slate-400 dark:text-slate-500">
        {{ t('admin.settings.email_reports_recipient_hint') }}
      </p>
    </div>
  </fieldset>
</template>
