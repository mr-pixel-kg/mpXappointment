<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { storeToRefs } from 'pinia';
import { Download, Loader2, Calendars, ClipboardList, Link, Mail, Users } from 'lucide-vue-next';
import type { Component } from 'vue';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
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
    <CardContent class="space-y-6">
      <div class="space-y-4">
        <Label class="text-base font-medium">{{ t('bulk.export.selectResources') }}</Label>
        <div class="grid grid-cols-2 gap-3">
          <Label
            v-for="type in resourceTypes"
            :key="type.key"
            class="hover:bg-accent flex cursor-pointer items-center gap-3 rounded-lg border p-4 transition-colors"
            :class="exportOptions[type.key] ? 'border-primary bg-accent' : ''"
          >
            <Checkbox
              :model-value="exportOptions[type.key]"
              @update:model-value="exportOptions[type.key] = $event as boolean"
            />
            <component
              :is="type.icon"
              class="text-muted-foreground h-4 w-4 shrink-0"
            />
            <span>{{ t(type.labelKey) }}</span>
          </Label>
        </div>
      </div>

      <Separator />

      <div class="flex items-center justify-between">
        <div>
          <Label class="text-base font-medium">{{ t('bulk.export.includeMedia') }}</Label>
          <p class="text-muted-foreground text-sm">
            {{ t('bulk.export.includeMediaDesc') }}
          </p>
        </div>
        <Switch
          :model-value="exportOptions.includeMedia"
          @update:model-value="exportOptions.includeMedia = $event"
        />
      </div>

      <Separator />

      <div class="flex justify-end">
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
