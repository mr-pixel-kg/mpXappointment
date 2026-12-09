<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { storeToRefs } from 'pinia';
import { Loader2 } from 'lucide-vue-next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  ImportStepper,
  ImportSelectStep,
  ImportPreviewStep,
  ImportResultsStep,
} from '@/components/organizations/settings/import';
import { useOrganizationStore } from '@/stores/organization.store';
import { useBulkOperations } from '@/composables/useBulkOperations';

const { t } = useI18n();
const organizationStore = useOrganizationStore();
const { currentOrganizationId } = storeToRefs(organizationStore);

const organizationId = computed(() => currentOrganizationId.value ?? '');

const {
  importStep,
  isMultiMode,
  selectedResourceType,
  selectedResourceTypes,
  selectedFile,
  upsertMode,
  zipManifest,
  dryRunResults,
  importResults,
  importLoading,
  importError,
  handleFileSelect,
  handleValidate,
  handleImport,
  resetImport,
  handleDownloadTemplate,
  downloadResultsCsv,
} = useBulkOperations(() => organizationId.value);
</script>

<template>
  <Card v-if="organizationId">
    <CardHeader>
      <CardTitle>{{ t('bulk.import.title') }}</CardTitle>
      <CardDescription>{{ t('bulk.import.description') }}</CardDescription>
    </CardHeader>
    <CardContent>
      <ImportStepper :current-step="importStep" />

      <ImportSelectStep
        v-if="importStep === 'select'"
        :selected-resource-type="selectedResourceType"
        :selected-resource-types="selectedResourceTypes"
        :selected-file="selectedFile"
        :upsert-mode="upsertMode"
        :loading="importLoading"
        :is-multi-mode="isMultiMode"
        @update:selected-resource-type="selectedResourceType = $event"
        @update:selected-resource-types="selectedResourceTypes = $event"
        @update:upsert-mode="upsertMode = $event"
        @file-select="handleFileSelect"
        @validate="handleValidate"
        @download-template="handleDownloadTemplate"
      />

      <ImportPreviewStep
        v-else-if="importStep === 'preview' && dryRunResults"
        :results="dryRunResults"
        :manifest="zipManifest ?? undefined"
        :loading="importLoading"
        :error="importError"
        @back="importStep = 'select'"
        @import="handleImport"
      />

      <div
        v-else-if="importStep === 'import'"
        class="flex flex-col items-center justify-center py-12"
      >
        <Loader2 class="text-primary h-8 w-8 animate-spin" />
        <p class="text-muted-foreground mt-4">
          {{ t('bulk.import.importing') }}
        </p>
      </div>

      <ImportResultsStep
        v-else-if="importStep === 'results' && importResults"
        :results="importResults"
        @reset="resetImport"
        @download-report="downloadResultsCsv"
      />
    </CardContent>
  </Card>
</template>
