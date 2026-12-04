import { useI18n } from '@shared-cross/Composables/useI18n';
import { useJsonApi } from '@shared-cross/Composables/useJsonApi';
import { useToast } from '@shared-cross/Composables/useToast';
import { type Ref, ref } from 'vue';

import type { SettingsPayload } from './types';

interface SendTestEmailResponse {
    data: { ok: boolean; status: 'ok' | 'not_configured' | 'failed' };
}

export interface UseSendTestEmailApi {
    recipient: Ref<string>;
    isSending: Ref<boolean>;
    sendTestEmail: () => Promise<void>;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function useSendTestEmail(mailPayload: () => SettingsPayload): UseSendTestEmailApi {
    const { t } = useI18n();
    const toast = useToast();
    const { post } = useJsonApi();

    const recipient = ref('');
    const isSending = ref(false);

    async function sendTestEmail(): Promise<void> {
        if (isSending.value) {
            return;
        }

        const email = recipient.value.trim();

        if (!EMAIL_PATTERN.test(email)) {
            toast.show(t('admin.settings.test_email_invalid_recipient'), { variant: 'error' });

            return;
        }

        isSending.value = true;

        try {
            const response = await post<SendTestEmailResponse>('/admin/settings/send-test-email', {
                json: { email, settings: mailPayload() },
            });

            if (response.data.ok) {
                toast.show(t('admin.settings.test_email_sent'));
            } else {
                const errorKey =
                    response.data.status === 'not_configured'
                        ? 'admin.settings.test_email_not_configured'
                        : 'admin.settings.test_email_failed';

                toast.show(t(errorKey), { variant: 'error' });
            }
        } catch {
            toast.show(t('admin.settings.test_email_failed'), { variant: 'error' });
        } finally {
            isSending.value = false;
        }
    }

    return { recipient, isSending, sendTestEmail };
}
