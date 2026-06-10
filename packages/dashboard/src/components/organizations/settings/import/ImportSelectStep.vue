<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  Upload,
  Download,
  FileText,
  Calendars,
  ClipboardList,
  Link,
  Mail,
  Users,
} from 'lucide-vue-next';
import type { Component } from 'vue';
import { Button } from '@/components/ui/button';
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
import { Switch } from '@/components/ui/switch';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Separator } from '@/components/ui/separator';
import type { BulkResourceType } from '@/types';

const props = defineProps<{
  selectedResourceType: BulkResourceType;
  selectedResourceTypes: BulkResourceType[];
  selectedFile: File | null;
  upsertMode: boolean;
  loading: boolean;
  isMultiMode: boolean;
}>();

const emit = defineEmits<{
  'update:selectedResourceType': [value: BulkResourceType];
  'update:selectedResourceTypes': [value: BulkResourceType[]];
  'update:upsertMode': [value: boolean];
  'file-select': [file: File | null];
  validate: [];
  'download-template': [type: BulkResourceType];
}>();

const { t } = useI18n();
const fileInput = ref<HTMLInputElement | null>(null);

const resourceTypes: {
  value: BulkResourceType;
  labelKey: string;
  descriptionKey: string;
  icon: Component;
}[] = [
  {
    value: 'invitations',
    labelKey: 'bulk.import.resourceTypes.invitations',
    descriptionKey: 'bulk.import.resourceTypes.invitationsDesc',
    icon: Mail,
  },
  {
    value: 'calendars',
    labelKey: 'bulk.import.resourceTypes.calendars',
    descriptionKey: 'bulk.import.resourceTypes.calendarsDesc',
    icon: Calendars,
  },
  {
    value: 'forms',
    labelKey: 'bulk.import.resourceTypes.forms',
    descriptionKey: 'bulk.import.resourceTypes.formsDesc',
    icon: ClipboardList,
  },
  {
    value: 'calendar-forms',
    labelKey: 'bulk.import.resourceTypes.calendarForms',
    descriptionKey: 'bulk.import.resourceTypes.calendarFormsDesc',
    icon: Link,
  },
  {
    value: 'members',
    labelKey: 'bulk.import.resourceTypes.members',
    descriptionKey: 'bulk.import.resourceTypes.membersDesc',
    icon: Users,
  },
];

function toggleResourceType(type: BulkResourceType, checked: boolean) {
  const current = [...props.selectedResourceTypes];
  if (checked && !current.includes(type)) {
    current.push(type);
  } else if (!checked) {
    const idx = current.indexOf(type);
    if (idx !== -1) current.splice(idx, 1);
  }
  emit('update:selectedResourceTypes', current);
}

function onDrop(e: DragEvent) {
  const file = e.dataTransfer?.files?.[0];
  if (file) emit('file-select', file);
}

function onFileChange(e: Event) {
  const target = e.target as HTMLInputElement;
  const file = target.files?.[0];
  if (file) emit('file-select', file);
}
</script>

<template>
  <div class="space-y-8">
    <FieldSet>
      <FieldLegend variant="label">
        {{ t('bulk.import.uploadFile') }}
      </FieldLegend>
      <button
        type="button"
        class="border-input hover:border-primary hover:bg-accent/50 flex w-full flex-col items-center gap-2 rounded-lg border border-dashed px-6 py-10 text-center transition-colors"
        @dragover.prevent
        @drop.prevent="onDrop"
        @click="fileInput?.click()"
      >
        <Upload class="text-muted-foreground h-6 w-6" />
        <span class="text-sm font-medium">{{ t('bulk.import.dropzone') }}</span>
        <span class="text-muted-foreground text-xs">{{ t('bulk.import.dropzoneFormats') }}</span>
        <input
          ref="fileInput"
          type="file"
          accept=".csv,.zip"
          class="hidden"
          @change="onFileChange"
        >
      </button>
      <div
        v-if="selectedFile"
        class="bg-muted/40 flex items-center gap-2 rounded-md border px-3 py-2 text-sm"
      >
        <FileText class="text-muted-foreground h-4 w-4 shrink-0" />
        <span class="truncate font-medium">{{ selectedFile.name }}</span>
        <span class="text-muted-foreground ml-auto shrink-0">{{
          t('bulk.import.fileSize', { size: (selectedFile.size / 1024).toFixed(1) })
        }}</span>
      </div>
    </FieldSet>

    <FieldSet>
      <FieldLegend variant="label">
        {{ t('bulk.import.selectResourceType') }}
      </FieldLegend>

      <div
        v-if="isMultiMode"
        class="grid gap-3 sm:grid-cols-2"
      >
        <FieldLabel
          v-for="type in resourceTypes"
          :key="type.value"
          :for="`check-${type.value}`"
        >
          <Field orientation="horizontal">
            <Checkbox
              :id="`check-${type.value}`"
              :model-value="selectedResourceTypes.includes(type.value)"
              @update:model-value="toggleResourceType(type.value, $event as boolean)"
            />
            <component
              :is="type.icon"
              class="text-muted-foreground size-4 shrink-0"
            />
            <FieldContent>
              <FieldTitle>{{ t(type.labelKey) }}</FieldTitle>
              <FieldDescription>{{ t(type.descriptionKey) }}</FieldDescription>
            </FieldContent>
          </Field>
        </FieldLabel>
      </div>

      <RadioGroup
        v-else
        :model-value="selectedResourceType"
        class="grid gap-3 sm:grid-cols-2"
        @update:model-value="emit('update:selectedResourceType', $event as BulkResourceType)"
      >
        <FieldLabel
          v-for="type in resourceTypes"
          :key="type.value"
          :for="type.value"
        >
          <Field orientation="horizontal">
            <RadioGroupItem
              :id="type.value"
              :value="type.value"
            />
            <component
              :is="type.icon"
              class="text-muted-foreground size-4 shrink-0"
            />
            <FieldContent>
              <FieldTitle>{{ t(type.labelKey) }}</FieldTitle>
              <FieldDescription>{{ t(type.descriptionKey) }}</FieldDescription>
            </FieldContent>
          </Field>
        </FieldLabel>
      </RadioGroup>
    </FieldSet>

    <Separator />

    <Field orientation="horizontal">
      <FieldContent>
        <FieldLabel for="upsert-mode">
          {{ t('bulk.import.upsertMode') }}
        </FieldLabel>
        <FieldDescription>{{ t('bulk.import.upsertModeDesc') }}</FieldDescription>
      </FieldContent>
      <Switch
        id="upsert-mode"
        :model-value="upsertMode"
        @update:model-value="emit('update:upsertMode', $event)"
      />
    </Field>

    <div class="space-y-3">
      <FieldDescription>{{ t('bulk.import.downloadTemplates') }}</FieldDescription>
      <div class="flex flex-wrap gap-2">
        <Button
          v-for="type in resourceTypes"
          :key="type.value"
          variant="outline"
          size="sm"
          @click="emit('download-template', type.value)"
        >
          <Download class="mr-1 h-3 w-3" />
          {{ t(type.labelKey) }}
        </Button>
      </div>
    </div>

    <div class="flex justify-end border-t pt-6">
      <Button
        :disabled="!selectedFile || loading || (isMultiMode && selectedResourceTypes.length === 0)"
        @click="emit('validate')"
      >
        {{ t('bulk.import.validate') }}
      </Button>
    </div>
  </div>
</template>
