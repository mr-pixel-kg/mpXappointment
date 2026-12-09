<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { storeToRefs } from 'pinia';
import { ChevronDown } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  ImportSelectStep,
  ImportPreviewStep,
  ImportResultsStep,
  RESOURCE_TYPES,
  resourceTypeLabelKey,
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

const showPreview = computed(
  () => (importStep.value === 'preview' || importStep.value === 'import') && !!dryRunResults.value,
);

const description = computed(() => {
  if (showPreview.value) return t('bulk.import.previewDescription');
  if (importStep.value === 'results') return t('bulk.import.resultsDescription');
  return t('bulk.import.description');
});
</script>

<template>
  <Card v-if="organizationId">
    <CardHeader>
      <CardTitle>{{ t('bulk.import.title') }}</CardTitle>
      <CardDescription>{{ description }}</CardDescription>
      <CardAction v-if="importStep === 'select'">
        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button
              variant="outline"
              size="sm"
            >
              {{ t('bulk.import.templates') }}
              <ChevronDown class="text-muted-foreground size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              v-for="type in RESOURCE_TYPES"
              :key="type"
              @select="handleDownloadTemplate(type)"
            >
              {{ t(resourceTypeLabelKey(type)) }}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </CardAction>
    </CardHeader>
    <CardContent>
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
      />

      <ImportPreviewStep
        v-else-if="showPreview && dryRunResults"
        :results="dryRunResults"
        :manifest="zipManifest ?? undefined"
        :loading="importLoading"
        :error="importError"
        @back="importStep = 'select'"
        @import="handleImport"
      />

      <ImportResultsStep
        v-else-if="importStep === 'results' && importResults"
        :results="importResults"
        @reset="resetImport"
        @download-report="downloadResultsCsv"
      />
    </CardContent>
  </Card>
</template>
