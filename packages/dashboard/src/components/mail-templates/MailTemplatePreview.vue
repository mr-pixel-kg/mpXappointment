<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { AlertCircle } from 'lucide-vue-next';

defineProps<{
  html: string;
  subject: string | null;
  error: string | null;
  isLoading: boolean;
}>();

const { t } = useI18n();
</script>

<template>
  <div class="flex h-full min-h-[400px] flex-col gap-2">
    <div
      v-if="subject"
      class="text-muted-foreground truncate rounded-md border px-3 py-2 text-sm"
    >
      <span class="font-medium">{{ t('mailTemplates.preview.subject') }}:</span>
      {{ subject }}
    </div>

    <div class="relative flex-1 overflow-hidden rounded-md border">
      <div
        v-if="isLoading"
        class="bg-muted/50 absolute inset-0 z-10 flex items-center justify-center"
      >
        <div class="border-primary h-6 w-6 animate-spin rounded-full border-2 border-t-transparent" />
      </div>

      <div
        v-if="error"
        class="text-destructive flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-sm"
        role="alert"
      >
        <AlertCircle class="h-5 w-5" />
        <span>{{ error }}</span>
      </div>

      <iframe
        v-else-if="html"
        :key="html"
        :srcdoc="html"
        class="h-full w-full bg-white"
        sandbox=""
        :title="t('mailTemplates.preview.title')"
      />

      <div
        v-else
        class="text-muted-foreground flex h-full items-center justify-center text-sm"
      >
        {{ t('mailTemplates.preview.empty') }}
      </div>
    </div>
  </div>
</template>
