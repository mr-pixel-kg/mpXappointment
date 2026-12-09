<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { CircleAlert, Loader2 } from 'lucide-vue-next';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import ImportResultTable from './ImportResultTable.vue';
import type { BulkImportResult, BulkExportManifest } from '@/types';

const props = defineProps<{
  results: BulkImportResult[];
  manifest?: BulkExportManifest;
  loading: boolean;
  error: string | null;
}>();

const emit = defineEmits<{
  back: [];
  import: [];
}>();

const { t, locale } = useI18n();

const hasFailures = computed(() => props.results.some((r) => r.failed > 0));

const manifestLine = computed(() => {
  if (!props.manifest) return null;
  const date = new Intl.DateTimeFormat(locale.value, { dateStyle: 'medium' }).format(
    new Date(props.manifest.exportedAt),
  );
  return t('bulk.import.exportedFrom', { organization: props.manifest.organization.name, date });
});
</script>

<template>
  <div class="space-y-6">
    <p
      v-if="manifestLine"
      class="text-muted-foreground text-sm"
    >
      {{ manifestLine }}
    </p>

    <Alert
      v-if="error || hasFailures"
      variant="destructive"
    >
      <CircleAlert />
      <AlertDescription>
        {{ error || t('bulk.import.preview.errorWarning') }}
      </AlertDescription>
    </Alert>

    <ImportResultTable
      :results="results"
      variant="preview"
    />

    <div class="flex justify-end gap-2">
      <Button
        variant="outline"
        :disabled="loading"
        @click="emit('back')"
      >
        {{ t('bulk.import.back') }}
      </Button>
      <Button
        :disabled="hasFailures || loading"
        @click="emit('import')"
      >
        <Loader2
          v-if="loading"
          class="size-4 animate-spin"
        />
        {{ t('bulk.import.importNow') }}
      </Button>
    </div>
  </div>
</template>
