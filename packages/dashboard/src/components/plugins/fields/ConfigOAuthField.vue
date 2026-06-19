<script setup lang="ts">
import { ref, computed, onUnmounted, inject, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Field, FieldLabel, FieldDescription, FieldError } from '@/components/ui/field';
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
import { calendarPluginsApi } from '@/api/plugins.api';

const props = defineProps<{
  fieldKey: string;
  config: ConfigField;
  modelValue?: unknown;
  error?: string;
  disabled?: boolean;
  organizationId?: string;
  calendarId?: string;
  pluginName?: string;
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
const provider = computed(() => props.config.oauthProvider);
const providerName = computed(() => props.pluginName?.trim() || t('plugins.oauth.fallbackName'));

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
let activeChannel: BroadcastChannel | null = null;
let activePollTimeout: ReturnType<typeof setTimeout> | null = null;

async function checkOAuthStatus(): Promise<boolean> {
  const providerId = provider.value;
  if (!providerId) return false;
  try {
    const result = await calendarPluginsApi.getOne(
      organizationId.value,
      calendarId.value,
      providerId,
      { resolveSchema: true },
    );
    const schema = result.manifest?.configSchema?.calendar;
    const oauthField = schema
      ? Object.values(schema).find((f: ConfigField) => f.type === 'oauth')
      : undefined;
    if (oauthField?.oauthStatus?.connected) {
      localConnected.value = true;
      localEmail.value = oauthField.oauthStatus.email;
      localConnectedAt.value = oauthField.oauthStatus.connectedAt ?? new Date().toISOString();
      emit('update:modelValue', { connected: true, email: oauthField.oauthStatus.email });
      toast.success(t('plugins.oauth.connected'));
      emit('oauth-connected');
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function cleanupPopup() {
  if (activePollTimeout) {
    clearTimeout(activePollTimeout);
    activePollTimeout = null;
  }
  activeChannel?.close();
  activeChannel = null;
  activePopup = null;
}

async function startConnect() {
  const providerId = provider.value;
  if (!organizationId.value || !calendarId.value || !providerId) return;

  isConnecting.value = true;
  try {
    const { authorizationUrl } = await oauthApi.getAuthorizationUrl(
      organizationId.value,
      calendarId.value,
      providerId,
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

    let settled = false;
    const settle = () => {
      if (settled) return;
      settled = true;
      cleanupPopup();
      isConnecting.value = false;
    };

    if ('BroadcastChannel' in window) {
      const channel = new BroadcastChannel('oauth-result');
      channel.onmessage = async (event) => {
        if (settled || !event.data?.success) return;
        const ok = await checkOAuthStatus();
        if (ok) settle();
      };
      activeChannel = channel;
    }

    let popupClosedAt: number | null = null;
    const poll = async () => {
      if (settled) return;

      if (activePopup?.closed) {
        if (!popupClosedAt) popupClosedAt = Date.now();
        if (Date.now() - popupClosedAt > 10_000) {
          settle();
          return;
        }
      }

      const ok = await checkOAuthStatus();
      if (ok) {
        activePopup?.close();
        settle();
        return;
      }

      activePollTimeout = setTimeout(poll, 2000);
    };
    activePollTimeout = setTimeout(poll, 2000);
  } catch (error) {
    console.error('Failed to start OAuth:', error);
    toast.error(t('plugins.oauth.connectError', { name: providerName.value }));
    isConnecting.value = false;
  }
}

async function disconnect() {
  const providerId = provider.value;
  if (!organizationId.value || !calendarId.value || !providerId) return;

  isDisconnecting.value = true;
  try {
    await oauthApi.disconnect(organizationId.value, calendarId.value, providerId);
    localConnected.value = false;
    localEmail.value = undefined;
    localConnectedAt.value = undefined;
    emit('oauth-disconnected');
    emit('update:modelValue', undefined);
    toast.success(t('plugins.oauth.disconnected', { name: providerName.value }));
  } catch (error) {
    console.error('Failed to disconnect:', error);
    toast.error(t('plugins.oauth.disconnectError', { name: providerName.value }));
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

onUnmounted(() => {
  cleanupPopup();
});
</script>

<template>
  <Field :data-invalid="!!error || undefined">
    <FieldLabel :for="fieldKey">
      {{ config.label || t('plugins.oauth.account', { name: providerName }) }}
      <span
        v-if="config.required"
        class="text-destructive"
      >*</span>
    </FieldLabel>

    <div
      v-if="connected"
      class="flex items-center justify-between rounded-lg border p-4"
    >
      <div class="flex min-w-0 items-center gap-3">
        <div
          class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30"
        >
          <CheckCircle2 class="h-4.5 w-4.5 text-green-600 dark:text-green-400" />
        </div>
        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <span class="truncate text-sm font-medium">{{ accountEmail }}</span>
            <Badge
              variant="outline"
              class="shrink-0 text-xs text-green-700 dark:text-green-400"
            >
              {{ t('plugins.oauth.connected') }}
            </Badge>
          </div>
          <p
            v-if="connectedAt"
            class="text-muted-foreground truncate text-xs"
          >
            {{ t('plugins.oauth.connectedSince', { date: formatDate(connectedAt) }) }}
          </p>
        </div>
      </div>

      <AlertDialog>
        <AlertDialogTrigger as-child>
          <Button
            variant="outline"
            size="sm"
            class="ml-4 shrink-0"
            :disabled="disabled || isDisconnecting"
          >
            <Loader2
              v-if="isDisconnecting"
              class="h-4 w-4 animate-spin"
            />
            <Unlink
              v-else
              class="h-4 w-4"
            />
            {{ t('plugins.oauth.disconnect') }}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {{ t('plugins.oauth.disconnectTitle', { name: providerName }) }}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {{ t('plugins.oauth.disconnectConfirm', { name: providerName }) }}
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

    <div
      v-else
      class="flex items-center justify-between rounded-lg border border-dashed p-4"
    >
      <div class="min-w-0 flex-1">
        <FieldDescription
          v-if="config.description"
          class="mt-0"
        >
          {{ config.description }}
        </FieldDescription>
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        :disabled="disabled || isConnecting"
        class="ml-4 shrink-0"
        @click="startConnect"
      >
        <Loader2
          v-if="isConnecting"
          class="h-4 w-4 animate-spin"
        />
        <Link2
          v-else
          class="h-4 w-4"
        />
        {{ t('plugins.oauth.connectAccount', { name: providerName }) }}
      </Button>
    </div>

    <FieldError
      v-if="error"
      :errors="[error]"
    />
  </Field>
</template>
