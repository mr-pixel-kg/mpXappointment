<script setup lang="ts">
import { watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { useVersionCheck } from '@/composables/useVersionCheck';

const { t } = useI18n();
const { latestVersion, isUpdateAvailable, reload } = useVersionCheck();

watch(isUpdateAvailable, (available) => {
  if (!available) return;

  toast.info(t('appUpdate.title'), {
    id: 'app-update',
    description: t('appUpdate.description', { version: latestVersion.value }),
    duration: Number.POSITIVE_INFINITY,
    action: {
      label: t('appUpdate.reload'),
      onClick: reload,
    },
  });
});
</script>

<template>
  <div class="hidden" />
</template>
