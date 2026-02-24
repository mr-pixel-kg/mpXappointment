import { ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';

import { bulkApi } from '@/api/bulk.api';
import { getApiErrorMessage } from '@/utils/error';
import type {
  BulkResourceType,
  BulkImportResult,
  BulkExportManifest,
  BulkExportOptions,
  ImportStep,
  ImportMode,
} from '@/types';

const ALL_RESOURCE_TYPES: BulkResourceType[] = [
  'invitations',
  'calendars',
  'forms',
  'calendar-forms',
  'members',
];

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function useBulkOperations(organizationId: () => string) {
  const { t } = useI18n();

  // Import state
  const importStep = ref<ImportStep>('select');
  const importMode = ref<ImportMode>('single');
  const selectedResourceType = ref<BulkResourceType>('invitations');
  const selectedResourceTypes = ref<BulkResourceType[]>([...ALL_RESOURCE_TYPES]);
  const selectedFile = ref<File | null>(null);
  const upsertMode = ref(false);
  const dryRunResults = ref<BulkImportResult[] | null>(null);
  const importResults = ref<BulkImportResult[] | null>(null);
  const zipManifest = ref<BulkExportManifest | null>(null);
  const importLoading = ref(false);
  const importError = ref<string | null>(null);

  // Export state
  const exportOptions = ref<BulkExportOptions>({
    invitations: true,
    calendars: true,
    forms: true,
    calendarForms: true,
    members: true,
    includeMedia: false,
  });
  const exportLoading = ref(false);

  const isMultiMode = computed(() => importMode.value === 'multi');
  const hasFile = computed(() => selectedFile.value !== null);
  const hasSelectedResourceTypes = computed(() =>
    isMultiMode.value ? selectedResourceTypes.value.length > 0 : true,
  );

  function detectResourceTypeFromFilename(filename: string): BulkResourceType | null {
    const lower = filename.toLowerCase();
    const typePatterns: { type: BulkResourceType; patterns: string[] }[] = [
      { type: 'calendar-forms', patterns: ['calendar-forms', 'calendar_forms', 'calendarforms'] },
      { type: 'invitations', patterns: ['invitations', 'invitation'] },
      { type: 'calendars', patterns: ['calendars', 'calendar'] },
      { type: 'members', patterns: ['members', 'member'] },
      { type: 'forms', patterns: ['forms', 'form'] },
    ];
    for (const { type, patterns } of typePatterns) {
      if (patterns.some((p) => lower.includes(p))) return type;
    }
    return null;
  }

  function handleFileSelect(file: File | null) {
    selectedFile.value = file;
    importError.value = null;

    if (file?.name.endsWith('.zip')) {
      importMode.value = 'multi';
    } else {
      importMode.value = 'single';
      if (file) {
        const detected = detectResourceTypeFromFilename(file.name);
        if (detected) selectedResourceType.value = detected;
      }
    }
  }

  function buildImportOptions(validate: boolean) {
    const base = { validate, upsert: upsertMode.value };
    if (isMultiMode.value) {
      const selected = selectedResourceTypes.value;
      const allSelected = selected.length >= ALL_RESOURCE_TYPES.length;
      if (allSelected) return base;
      const flags: Record<string, boolean> = {};
      for (const type of selected) {
        const key = type === 'calendar-forms' ? 'calendarForms' : type;
        flags[key] = true;
      }
      return { ...base, ...flags };
    }
    return {
      ...base,
      resourceType: selectedResourceType.value,
    };
  }

  async function handleValidate() {
    if (!selectedFile.value) return;

    importLoading.value = true;
    importError.value = null;

    try {
      const response = await bulkApi.import(
        organizationId(),
        selectedFile.value,
        buildImportOptions(true),
      );
      dryRunResults.value = response.results;
      zipManifest.value = response.manifest ?? null;
      importStep.value = 'preview';
    } catch (error) {
      importError.value = getApiErrorMessage(error, t('bulk.import.errors.validationFailed'));
      toast.error(importError.value);
    } finally {
      importLoading.value = false;
    }
  }

  async function handleImport() {
    if (!selectedFile.value) return;

    importLoading.value = true;
    importStep.value = 'import';
    importError.value = null;
    importResults.value = null;

    try {
      const response = await bulkApi.import(
        organizationId(),
        selectedFile.value,
        buildImportOptions(false),
      );
      importResults.value = response.results;
      importStep.value = 'results';
      toast.success(t('bulk.import.success'));
    } catch (error) {
      importError.value = getApiErrorMessage(error, t('bulk.import.errors.importFailed'));
      toast.error(importError.value);
      importStep.value = 'preview';
    } finally {
      importLoading.value = false;
    }
  }

  function resetImport() {
    importStep.value = 'select';
    importMode.value = 'single';
    selectedFile.value = null;
    selectedResourceTypes.value = [...ALL_RESOURCE_TYPES];
    dryRunResults.value = null;
    importResults.value = null;
    zipManifest.value = null;
    importError.value = null;
    upsertMode.value = false;
  }

  async function handleExport() {
    exportLoading.value = true;

    try {
      const { blob, filename } = await bulkApi.exportOrganization(
        organizationId(),
        exportOptions.value,
      );
      triggerDownload(blob, filename);
      toast.success(t('bulk.export.success'));
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('bulk.export.errors.exportFailed')));
    } finally {
      exportLoading.value = false;
    }
  }

  async function handleDownloadTemplate(resourceType: BulkResourceType) {
    try {
      const { blob, filename } = await bulkApi.downloadTemplate(organizationId(), resourceType);
      triggerDownload(blob, filename);
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('bulk.import.errors.templateFailed')));
    }
  }

  function generateResultsCsv(): string {
    const results = importResults.value;
    if (!results || results.length === 0) return '';

    const isMulti = results.length > 1;
    const headers = isMulti
      ? ['Resource Type', 'CSV Row', 'Import Status', 'Identifier', 'Resource ID', 'Details']
      : ['CSV Row', 'Import Status', 'Identifier', 'Resource ID', 'Details'];

    const rows: (string | number)[][] = [];
    for (const result of results) {
      for (const r of result.results) {
        const row = isMulti
          ? [
              result.resourceType,
              r.row,
              r.status,
              r.identifier || '',
              r.resourceId || '',
              r.reason || '',
            ]
          : [r.row, r.status, r.identifier || '', r.resourceId || '', r.reason || ''];
        rows.push(row);
      }
    }

    const csvContent = [
      headers.join(','),
      ...rows.map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')),
    ].join('\n');

    return '\uFEFF' + csvContent;
  }

  function downloadResultsCsv() {
    const csv = generateResultsCsv();
    if (!csv) return;

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const orgSlug = zipManifest.value?.organization.slug || 'org';
    const timestamp = new Date()
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}/, '');
    const resourceSuffix = isMultiMode.value ? 'all' : selectedResourceType.value;
    triggerDownload(
      blob,
      `mpxappointment_${orgSlug}_import-results_${resourceSuffix}_${timestamp}.csv`,
    );
  }

  return {
    // Import
    importStep,
    importMode,
    isMultiMode,
    selectedResourceType,
    selectedResourceTypes,
    selectedFile,
    upsertMode,
    dryRunResults,
    importResults,
    zipManifest,
    importLoading,
    importError,
    hasFile,
    hasSelectedResourceTypes,
    handleFileSelect,
    handleValidate,
    handleImport,
    resetImport,
    // Export
    exportOptions,
    exportLoading,
    handleExport,
    // Templates
    handleDownloadTemplate,
    // Results
    generateResultsCsv,
    downloadResultsCsv,
  };
}
