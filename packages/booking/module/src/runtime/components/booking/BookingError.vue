<script setup lang="ts">
import { useI18n } from '#imports';
import { AlertCircle } from 'lucide-vue-next';

defineProps<{
  message: string;
  retryable?: boolean;
}>();

const emit = defineEmits<{
  retry: [];
}>();

const { t } = useI18n();
</script>

<template>
  <Alert variant="destructive" class="mb-6">
    <AlertCircle class="h-4 w-4" />
    <AlertTitle>{{ t('publicBooking.errorTitle') }}</AlertTitle>
    <AlertDescription class="flex items-center justify-between">
      <span>{{ message }}</span>
      <Button v-if="retryable" variant="outline" size="sm" @click="emit('retry')">
        {{ t('publicBooking.errors.retry') }}
      </Button>
    </AlertDescription>
  </Alert>
</template>
