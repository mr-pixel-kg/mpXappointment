<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, inject, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Loader2, Link2, Unlink, CheckCircle2 } from 'lucide-vue-next';
import type { ConfigField } from '@/types';
import { oauthApi } from '@/api/oauth.api';

interface OAuthCallbackMessage {
  type: 'oauth-callback';
  success: boolean;
  email?: string;
  error?: string;
  errorDescription?: string;
}

const props = defineProps<{
  fieldKey: string;
  config: ConfigField;
  modelValue?: unknown;
  error?: string;
  disabled?: boolean;
  organizationId?: string;
  calendarId?: string;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: unknown];
  'oauth-connected': [];
  'oauth-disconnected': [];
}>();

const { t } = useI18n();

const injectedOrgId = inject<string>('organizationId', '');
const injectedCalId = inject<string>('calendarId', '');

const isConnecting = ref(false);
const isDisconnecting = ref(false);

const localConnected = ref<boolean | null>(null);
const localEmail = ref<string | undefined>(undefined);
const localConnectedAt = ref<string | undefined>(undefined);

const organizationId = computed(() => props.organizationId || injectedOrgId);
const calendarId = computed(() => props.calendarId || injectedCalId);
const provider = computed(() => props.config.oauthProvider || 'microsoft-calendar');

const oauthStatus = computed(() => props.config.oauthStatus);

const connected = computed(() => {
  if (localConnected.value !== null) {
    return localConnected.value;
  }
  return oauthStatus.value?.connected || false;
});

const accountEmail = computed(() => {
  if (localConnected.value !== null) {
    return localEmail.value;
  }
  return oauthStatus.value?.email;
});

const connectedAt = computed(() => {
  if (localConnected.value !== null) {
    return localConnectedAt.value;
  }
  return oauthStatus.value?.connectedAt;
});

watch(
  oauthStatus,
  () => {
    localConnected.value = null;
    localEmail.value = undefined;
    localConnectedAt.value = undefined;
  },
  { immediate: true },
);

let activePopup: Window | null = null;
let popupCheckInterval: ReturnType<typeof setInterval> | null = null;
let receivedPostMessage = false;

function handleOAuthMessage(event: MessageEvent) {
  if (event.origin !== window.location.origin) return;

  const data = event.data as OAuthCallbackMessage;
  if (data?.type !== 'oauth-callback') return;

  receivedPostMessage = true;
  cleanupPopup();

  if (data.success) {
    localConnected.value = true;
    localEmail.value = data.email;
    localConnectedAt.value = new Date().toISOString();

    emit('oauth-connected');
    emit('update:modelValue', { connected: true, email: data.email });
    toast.success(t('plugins.oauth.connected'));
  } else {
    const errorMsg = data.errorDescription || data.error || t('plugins.oauth.connectError');
    toast.error(errorMsg);
  }

  isConnecting.value = false;
}

function cleanupPopup() {
  if (popupCheckInterval) {
    clearInterval(popupCheckInterval);
    popupCheckInterval = null;
  }
  activePopup = null;
}

async function startConnect() {
  if (!organizationId.value || !calendarId.value) return;

  isConnecting.value = true;
  receivedPostMessage = false;
  try {
    const { authorizationUrl } = await oauthApi.getAuthorizationUrl(
      organizationId.value,
      calendarId.value,
      provider.value,
    );

    activePopup = window.open(
      authorizationUrl,
      'oauth-popup',
      'width=600,height=700,scrollbars=yes',
    );

    if (!activePopup) {
      toast.error(t('plugins.oauth.popupBlocked'));
      isConnecting.value = false;
      return;
    }

    popupCheckInterval = setInterval(() => {
      if (activePopup?.closed) {
        cleanupPopup();
        if (isConnecting.value) {
          isConnecting.value = false;
          if (!receivedPostMessage) {
            emit('oauth-connected');
          }
        }
      }
    }, 1000);
  } catch (error) {
    console.error('Failed to start OAuth:', error);
    toast.error(t('plugins.oauth.connectError'));
    isConnecting.value = false;
  }
}

async function disconnect() {
  if (!organizationId.value || !calendarId.value) return;

  isDisconnecting.value = true;
  try {
    await oauthApi.disconnect(organizationId.value, calendarId.value, provider.value);
    localConnected.value = false;
    localEmail.value = undefined;
    localConnectedAt.value = undefined;
    emit('oauth-disconnected');
    emit('update:modelValue', undefined);
    toast.success(t('plugins.oauth.disconnected'));
  } catch (error) {
    console.error('Failed to disconnect:', error);
    toast.error(t('plugins.oauth.disconnectError'));
  } finally {
    isDisconnecting.value = false;
  }
}

function formatDate(dateStr?: string): string {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

onMounted(() => {
  window.addEventListener('message', handleOAuthMessage);
});

onUnmounted(() => {
  window.removeEventListener('message', handleOAuthMessage);
  cleanupPopup();
});
</script>

<template>
  <div class="space-y-3">
    <Label :for="fieldKey" class="flex items-center gap-2">
      {{ t('plugins.oauth.microsoftAccount') }}
      <span v-if="config.required" class="text-destructive">*</span>
    </Label>

    <div
      v-if="connected"
      class="bg-muted/30 flex items-center justify-between rounded-lg border p-4"
    >
      <div class="flex items-center gap-3">
        <div
          class="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30"
        >
          <CheckCircle2 class="h-5 w-5 text-green-600 dark:text-green-400" />
        </div>
        <div class="space-y-0.5">
          <div class="flex items-center gap-2">
            <span class="font-medium">{{ accountEmail }}</span>
          </div>
          <p v-if="connectedAt" class="text-muted-foreground text-sm">
            {{ t('plugins.oauth.connectedSince', { date: formatDate(connectedAt) }) }}
          </p>
        </div>
      </div>

      <AlertDialog>
        <AlertDialogTrigger as-child>
          <Button variant="outline" size="sm" :disabled="disabled || isDisconnecting">
            <Loader2 v-if="isDisconnecting" class="h-4 w-4 animate-spin" />
            <Unlink v-else class="h-4 w-4" />
            {{ t('plugins.oauth.disconnect') }}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{{ t('plugins.oauth.disconnectTitle') }}</AlertDialogTitle>
            <AlertDialogDescription>
              {{ t('plugins.oauth.disconnectConfirm') }}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{{ t('common.actions.cancel') }}</AlertDialogCancel>
            <AlertDialogAction
              class="bg-destructive hover:bg-destructive/90 text-white"
              @click="disconnect"
            >
              {{ t('plugins.oauth.disconnect') }}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>

    <div v-else class="space-y-3">
      <p v-if="config.description" class="text-muted-foreground text-sm">
        {{ config.description }}
      </p>

      <Button
        type="button"
        variant="outline"
        :disabled="disabled || isConnecting"
        @click="startConnect"
      >
        <Loader2 v-if="isConnecting" class="h-4 w-4 animate-spin" />
        <Link2 v-else class="h-4 w-4" />
        {{ t('plugins.oauth.connectMicrosoft') }}
      </Button>
    </div>

    <p v-if="error" class="text-destructive text-sm">
      {{ error }}
    </p>
  </div>
</template>
