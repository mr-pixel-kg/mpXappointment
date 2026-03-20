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
import { Label } from '@/components/ui/label';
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
  <div class="space-y-6">
    <div class="space-y-3">
      <Label class="text-base font-medium">{{ t('bulk.import.uploadFile') }}</Label>
      <div
        class="hover:border-primary cursor-pointer rounded-lg border-2 border-dashed p-6 text-center transition-colors"
        @dragover.prevent
        @drop.prevent="onDrop"
        @click="fileInput?.click()"
      >
        <Upload class="text-muted-foreground mx-auto h-8 w-8" />
        <p class="mt-2">
          {{ t('bulk.import.dropzone') }}
        </p>
        <p class="text-muted-foreground text-sm">
          {{ t('bulk.import.dropzoneFormats') }}
        </p>
        <input
          ref="fileInput"
          type="file"
          accept=".csv,.zip"
          class="hidden"
          @change="onFileChange"
        >
      </div>
      <p
        v-if="selectedFile"
        class="flex items-center gap-2 text-sm"
      >
        <FileText class="h-4 w-4" />
        {{ selectedFile.name }}
        <span class="text-muted-foreground">{{
          t('bulk.import.fileSize', { size: (selectedFile.size / 1024).toFixed(1) })
        }}</span>
      </p>
    </div>

    <div class="space-y-3">
      <Label class="text-base font-medium">{{ t('bulk.import.selectResourceType') }}</Label>

      <div
        v-if="isMultiMode"
        class="grid grid-cols-2 gap-3"
      >
        <Label
          v-for="type in resourceTypes"
          :key="type.value"
          :for="`check-${type.value}`"
          class="hover:bg-accent flex cursor-pointer items-start space-x-3 rounded-lg border p-4 transition-colors"
          :class="selectedResourceTypes.includes(type.value) ? 'border-primary bg-accent' : ''"
        >
          <Checkbox
            :id="`check-${type.value}`"
            :model-value="selectedResourceTypes.includes(type.value)"
            class="mt-0.5"
            @update:model-value="toggleResourceType(type.value, $event as boolean)"
          />
          <component
            :is="type.icon"
            class="text-muted-foreground h-4 w-4 shrink-0"
          />
          <div>
            <p class="font-medium">{{ t(type.labelKey) }}</p>
            <p class="text-muted-foreground text-sm">{{ t(type.descriptionKey) }}</p>
          </div>
        </Label>
      </div>

      <RadioGroup
        v-else
        :model-value="selectedResourceType"
        class="grid grid-cols-2 gap-3"
        @update:model-value="emit('update:selectedResourceType', $event as BulkResourceType)"
      >
        <Label
          v-for="type in resourceTypes"
          :key="type.value"
          :for="type.value"
          class="hover:bg-accent flex cursor-pointer items-start space-x-3 rounded-lg border p-4 transition-colors"
          :class="selectedResourceType === type.value ? 'border-primary bg-accent' : ''"
        >
          <RadioGroupItem
            :id="type.value"
            :value="type.value"
            class="mt-0.5"
          />
          <component
            :is="type.icon"
            class="text-muted-foreground h-4 w-4 shrink-0"
          />
          <div>
            <p class="font-medium">{{ t(type.labelKey) }}</p>
            <p class="text-muted-foreground text-sm">{{ t(type.descriptionKey) }}</p>
          </div>
        </Label>
      </RadioGroup>
    </div>

    <Separator />

    <div class="flex items-center justify-between">
      <div>
        <Label class="text-base font-medium">{{ t('bulk.import.upsertMode') }}</Label>
        <p class="text-muted-foreground text-sm">
          {{ t('bulk.import.upsertModeDesc') }}
        </p>
      </div>
      <Switch
        :model-value="upsertMode"
        @update:model-value="emit('update:upsertMode', $event)"
      />
    </div>

    <Separator />

    <div class="space-y-3">
      <Label class="text-muted-foreground text-sm">{{ t('bulk.import.downloadTemplates') }}</Label>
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

    <Separator />

    <div class="flex justify-end">
      <Button
        :disabled="!selectedFile || loading || (isMultiMode && selectedResourceTypes.length === 0)"
        @click="emit('validate')"
      >
        {{ t('bulk.import.validate') }}
      </Button>
    </div>
  </div>
</template>
