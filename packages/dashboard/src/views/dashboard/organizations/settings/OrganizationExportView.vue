<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { storeToRefs } from 'pinia';
import { Download, Loader2, Calendars, ClipboardList, Link, Mail, Users } from 'lucide-vue-next';
import type { Component } from 'vue';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from '@/components/ui/field';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { useOrganizationStore } from '@/stores/organization.store';
import { useBulkOperations } from '@/composables/useBulkOperations';

const { t } = useI18n();
const organizationStore = useOrganizationStore();
const { currentOrganizationId } = storeToRefs(organizationStore);

const organizationId = computed(() => currentOrganizationId.value ?? '');

const { exportOptions, exportLoading, handleExport } = useBulkOperations(
  () => organizationId.value,
);

const resourceTypes: {
  key: 'invitations' | 'calendars' | 'forms' | 'calendarForms' | 'members';
  labelKey: string;
  icon: Component;
}[] = [
  { key: 'invitations', labelKey: 'bulk.export.resources.invitations', icon: Mail },
  { key: 'calendars', labelKey: 'bulk.export.resources.calendars', icon: Calendars },
  { key: 'forms', labelKey: 'bulk.export.resources.forms', icon: ClipboardList },
  { key: 'calendarForms', labelKey: 'bulk.export.resources.calendarForms', icon: Link },
  { key: 'members', labelKey: 'bulk.export.resources.members', icon: Users },
];

const anySelected = computed(
  () =>
    exportOptions.value.invitations ||
    exportOptions.value.calendars ||
    exportOptions.value.forms ||
    exportOptions.value.calendarForms ||
    exportOptions.value.members,
);
</script>

<template>
  <Card v-if="organizationId">
    <CardHeader>
      <CardTitle>{{ t('bulk.export.title') }}</CardTitle>
      <CardDescription>{{ t('bulk.export.description') }}</CardDescription>
    </CardHeader>
    <CardContent class="space-y-8">
      <FieldSet>
        <FieldLegend variant="legend">
          {{ t('bulk.export.selectResources') }}
        </FieldLegend>
        <div class="grid gap-3 sm:grid-cols-2">
          <FieldLabel
            v-for="type in resourceTypes"
            :key="type.key"
          >
            <Field orientation="horizontal">
              <Checkbox
                :model-value="exportOptions[type.key]"
                @update:model-value="exportOptions[type.key] = $event as boolean"
              />
              <component
                :is="type.icon"
                class="text-muted-foreground size-4 shrink-0"
              />
              <FieldTitle>{{ t(type.labelKey) }}</FieldTitle>
            </Field>
          </FieldLabel>
        </div>
      </FieldSet>

      <Separator />

      <Field orientation="horizontal">
        <FieldContent>
          <FieldLabel for="include-media">
            {{ t('bulk.export.includeMedia') }}
          </FieldLabel>
          <FieldDescription>{{ t('bulk.export.includeMediaDesc') }}</FieldDescription>
        </FieldContent>
        <Switch
          id="include-media"
          :model-value="exportOptions.includeMedia"
          @update:model-value="exportOptions.includeMedia = $event"
        />
      </Field>

      <div class="flex justify-end border-t pt-6">
        <Button
          :disabled="!anySelected || exportLoading"
          @click="handleExport"
        >
          <Loader2
            v-if="exportLoading"
            class="mr-2 h-4 w-4 animate-spin"
          />
          <Download
            v-else
            class="mr-2 h-4 w-4"
          />
          {{ t('bulk.export.download') }}
        </Button>
      </div>
    </CardContent>
  </Card>
</template>
