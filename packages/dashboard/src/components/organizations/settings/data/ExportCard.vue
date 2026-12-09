<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { storeToRefs } from 'pinia';
import { Loader2 } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field';
import { useOrganizationStore } from '@/stores/organization.store';
import { useBulkOperations } from '@/composables/useBulkOperations';

type ExportKey = 'invitations' | 'calendars' | 'forms' | 'calendarForms' | 'members';

const { t } = useI18n();
const organizationStore = useOrganizationStore();
const { currentOrganizationId } = storeToRefs(organizationStore);

const organizationId = computed(() => currentOrganizationId.value ?? '');

const { exportOptions, exportLoading, handleExport } = useBulkOperations(
  () => organizationId.value,
);

const resourceKeys: ExportKey[] = ['calendars', 'forms', 'calendarForms', 'members', 'invitations'];

const anySelected = computed(() => resourceKeys.some((key) => exportOptions.value[key]));

function setResource(key: ExportKey, value: boolean) {
  exportOptions.value[key] = value;
  if (key === 'calendars' && !value) exportOptions.value.includeMedia = false;
}
</script>

<template>
  <Card v-if="organizationId">
    <CardHeader>
      <CardTitle>{{ t('bulk.export.title') }}</CardTitle>
      <CardDescription>{{ t('bulk.export.description') }}</CardDescription>
    </CardHeader>
    <CardContent>
      <FieldSet>
        <FieldLegend variant="label">
          {{ t('bulk.include') }}
        </FieldLegend>
        <div class="flex flex-wrap gap-x-6 gap-y-3">
          <Field
            v-for="key in resourceKeys"
            :key="key"
            orientation="horizontal"
            class="w-auto"
          >
            <Checkbox
              :id="`export-${key}`"
              :model-value="exportOptions[key]"
              @update:model-value="setResource(key, $event === true)"
            />
            <FieldLabel
              :for="`export-${key}`"
              class="font-normal"
            >
              {{ t(`bulk.import.resourceTypes.${key}`) }}
            </FieldLabel>
          </Field>
          <Field
            orientation="horizontal"
            class="w-auto"
            :data-disabled="!exportOptions.calendars || undefined"
          >
            <Checkbox
              id="export-media"
              :model-value="exportOptions.includeMedia"
              :disabled="!exportOptions.calendars"
              @update:model-value="exportOptions.includeMedia = $event === true"
            />
            <FieldLabel
              for="export-media"
              class="font-normal"
            >
              {{ t('bulk.export.includeMedia') }}
            </FieldLabel>
          </Field>
        </div>
      </FieldSet>
    </CardContent>
    <CardFooter class="justify-end">
      <Button
        :disabled="!anySelected || exportLoading"
        @click="handleExport"
      >
        <Loader2
          v-if="exportLoading"
          class="size-4 animate-spin"
        />
        {{ t('bulk.export.download') }}
      </Button>
    </CardFooter>
  </Card>
</template>
