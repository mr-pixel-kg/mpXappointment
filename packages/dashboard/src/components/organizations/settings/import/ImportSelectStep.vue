<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { FileText, Loader2, Upload, X } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@/components/ui/field';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { RESOURCE_TYPES, resourceTypeLabelKey } from './resource-types';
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
}>();

const { t } = useI18n();
const fileInput = ref<HTMLInputElement | null>(null);
const dragging = ref(false);

function toggleResourceType(type: BulkResourceType, checked: boolean) {
  const next = props.selectedResourceTypes.filter((value) => value !== type);
  if (checked) next.push(type);
  emit('update:selectedResourceTypes', next);
}

function onDrop(e: DragEvent) {
  dragging.value = false;
  const file = e.dataTransfer?.files?.[0];
  if (file) emit('file-select', file);
}

function onFileChange(e: Event) {
  const target = e.target as HTMLInputElement;
  const file = target.files?.[0];
  if (file) emit('file-select', file);
  target.value = '';
}

function formatSize(bytes: number) {
  return t('bulk.import.fileSize', { size: (bytes / 1024).toFixed(1) });
}
</script>

<template>
  <FieldGroup>
    <input
      ref="fileInput"
      type="file"
      accept=".csv,.zip"
      class="hidden"
      @change="onFileChange"
    >

    <button
      v-if="!selectedFile"
      type="button"
      :class="
        cn(
          'border-input hover:bg-muted/50 focus-visible:border-ring focus-visible:ring-ring/50 flex w-full flex-col items-center gap-1 rounded-lg border border-dashed px-6 py-10 text-center text-sm transition-colors outline-none focus-visible:ring-[3px]',
          dragging && 'border-primary bg-muted/50',
        )
      "
      @dragover.prevent="dragging = true"
      @dragleave="dragging = false"
      @drop.prevent="onDrop"
      @click="fileInput?.click()"
    >
      <Upload class="text-muted-foreground mb-2 size-5" />
      <span class="font-medium">{{ t('bulk.import.dropzone') }}</span>
      <span class="text-muted-foreground">{{ t('bulk.import.dropzoneFormats') }}</span>
    </button>

    <template v-else>
      <div class="flex items-center gap-3 rounded-lg border px-4 py-3 text-sm">
        <FileText class="text-muted-foreground size-4 shrink-0" />
        <span class="min-w-0 truncate font-medium">{{ selectedFile.name }}</span>
        <span class="text-muted-foreground shrink-0">{{ formatSize(selectedFile.size) }}</span>
        <Button
          variant="ghost"
          size="icon"
          class="ml-auto size-8 shrink-0"
          :aria-label="t('bulk.import.removeFile')"
          @click="emit('file-select', null)"
        >
          <X class="size-4" />
        </Button>
      </div>

      <FieldSet v-if="isMultiMode">
        <FieldLegend variant="label">
          {{ t('bulk.include') }}
        </FieldLegend>
        <div class="flex flex-wrap gap-x-6 gap-y-3">
          <Field
            v-for="type in RESOURCE_TYPES"
            :key="type"
            orientation="horizontal"
            class="w-auto"
          >
            <Checkbox
              :id="`import-${type}`"
              :model-value="selectedResourceTypes.includes(type)"
              @update:model-value="toggleResourceType(type, $event === true)"
            />
            <FieldLabel
              :for="`import-${type}`"
              class="font-normal"
            >
              {{ t(resourceTypeLabelKey(type)) }}
            </FieldLabel>
          </Field>
        </div>
      </FieldSet>

      <Field v-else>
        <FieldLabel for="import-resource-type">
          {{ t('bulk.import.selectResourceType') }}
        </FieldLabel>
        <Select
          :model-value="selectedResourceType"
          @update:model-value="emit('update:selectedResourceType', $event as BulkResourceType)"
        >
          <SelectTrigger
            id="import-resource-type"
            class="w-full"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem
              v-for="type in RESOURCE_TYPES"
              :key="type"
              :value="type"
            >
              {{ t(resourceTypeLabelKey(type)) }}
            </SelectItem>
          </SelectContent>
        </Select>
      </Field>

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

      <div class="flex justify-end">
        <Button
          :disabled="loading || (isMultiMode && selectedResourceTypes.length === 0)"
          @click="emit('validate')"
        >
          <Loader2
            v-if="loading"
            class="size-4 animate-spin"
          />
          {{ t('bulk.import.validate') }}
        </Button>
      </div>
    </template>
  </FieldGroup>
</template>
