<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watchEffect } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { Eye, Loader2 } from 'lucide-vue-next';
import { useAuthStore } from '@/stores/auth.store';
import { getApiErrorMessage } from '@/utils/error';

const BAR_HEIGHT = '2rem';

const { t } = useI18n();
const authStore = useAuthStore();

const isStopping = ref(false);
const now = ref(Date.now());
let ticker: ReturnType<typeof setInterval> | null = null;

const visible = computed(() => authStore.isImpersonating && !!authStore.user);

watchEffect(() => {
  document.documentElement.style.setProperty(
    '--impersonation-bar-height',
    visible.value ? BAR_HEIGHT : '0px',
  );
});

onMounted(() => {
  ticker = setInterval(() => {
    now.value = Date.now();
  }, 30 * 1000);
});

onBeforeUnmount(() => {
  if (ticker) clearInterval(ticker);
  document.documentElement.style.removeProperty('--impersonation-bar-height');
});

const targetName = computed(() => {
  const user = authStore.user;
  if (!user) return '';
  return [user.firstName, user.lastName].filter(Boolean).join(' ') || user.username;
});

const endsIn = computed(() => {
  const expiresAt = authStore.impersonation?.expiresAt;
  if (!expiresAt) return null;
  const minutes = Math.max(1, Math.ceil((new Date(expiresAt).getTime() - now.value) / 60000));
  return minutes === 1
    ? t('time.inMinute', { count: minutes })
    : t('time.inMinutes', { count: minutes });
});

async function handleStop() {
  isStopping.value = true;
  try {
    await authStore.stopImpersonation();
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('impersonation.stopError')));
    isStopping.value = false;
  }
}
</script>

<template>
  <div
    v-if="visible && authStore.user"
    class="fixed inset-x-0 top-0 z-40 flex h-(--impersonation-bar-height) items-center justify-center gap-3 bg-amber-500 px-3 text-xs font-medium text-amber-950 shadow-sm"
    role="status"
    aria-live="polite"
  >
    <Eye class="h-3.5 w-3.5 shrink-0" />
    <span class="min-w-0 truncate">
      {{ t('impersonation.banner', { name: targetName, email: authStore.user.email }) }}
    </span>
    <span
      v-if="endsIn"
      class="hidden shrink-0 opacity-70 sm:inline"
    >
      {{ t('impersonation.endsIn', { time: endsIn }) }}
    </span>
    <button
      type="button"
      class="inline-flex h-6 shrink-0 items-center gap-1 rounded-md bg-amber-950/15 px-2.5 font-semibold transition-colors hover:bg-amber-950/25 focus-visible:ring-2 focus-visible:ring-amber-950/50 focus-visible:outline-none disabled:opacity-60"
      :disabled="isStopping"
      @click="handleStop"
    >
      <Loader2
        v-if="isStopping"
        class="h-3 w-3 animate-spin"
      />
      {{ t('impersonation.stopShort') }}
    </button>
  </div>
</template>
