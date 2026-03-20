<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import draggable from 'vuedraggable';
import {
  GripVertical,
  Trash2,
  Type,
  Mail,
  Phone,
  Hash,
  AlignLeft,
  ChevronDown,
  ListChecks,
  Circle,
  CheckSquare,
  Star,
  Calendar,
  Clock,
  CalendarClock,
  Upload,
  Heading,
  Text,
  Minus,
  FileText,
} from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Empty } from '@/components/ui/empty';
import { cn } from '@/lib/utils';
import { FIELD_TYPE_CONFIG, type FormField, type FormFieldType } from '@/types';

const props = defineProps<{
  fields: FormField[];
  selectedFieldId: string | null;
}>();

const emit = defineEmits<{
  select: [fieldId: string | null];
  delete: [fieldId: string];
  reorder: [fields: FormField[]];
}>();

const { t } = useI18n();

const iconMap: Record<string, typeof Type> = {
  Type,
  Mail,
  Phone,
  Hash,
  AlignLeft,
  ChevronDown,
  ListChecks,
  Circle,
  CheckSquare,
  Star,
  Calendar,
  Clock,
  CalendarClock,
  Upload,
  Heading,
  Text,
  Minus,
};

function getIcon(iconName: string) {
  return iconMap[iconName] || FileText;
}

const localFields = computed({
  get: () => props.fields,
  set: (value) => emit('reorder', value),
});

function getFieldLabel(field: FormField): string {
  return field.label || t('forms.builder.untitledField');
}

function getFieldDescription(field: FormField): string {
  const config = FIELD_TYPE_CONFIG[field.type];
  const parts: string[] = [t(config.labelKey)];

  if (field.required) {
    parts.push(t('forms.builder.required'));
  }

  if (field.options?.length) {
    parts.push(t('forms.builder.optionCount', { count: field.options.length }));
  }

  return parts.join(' · ');
}
</script>

<template>
  <div class="space-y-2">
    <div class="text-muted-foreground text-xs font-medium tracking-wide uppercase">
      {{ t('forms.builder.fields') }}
    </div>

    <template v-if="fields.length > 0">
      <draggable
        v-model="localFields"
        item-key="id"
        handle=".drag-handle"
        ghost-class="opacity-50"
        class="space-y-2"
      >
        <template #item="{ element: field }">
          <div
            :class="
              cn(
                'group flex cursor-pointer items-center gap-2 rounded-md border p-3 transition-colors',
                selectedFieldId === field.id
                  ? 'border-primary bg-primary/5'
                  : 'border-border hover:bg-muted/50',
              )
            "
            @click="emit('select', field.id)"
          >
            <div
              class="drag-handle text-muted-foreground cursor-grab opacity-0 transition-opacity group-hover:opacity-100"
            >
              <GripVertical class="h-4 w-4" />
            </div>

            <div
              class="bg-muted text-muted-foreground flex h-8 w-8 shrink-0 items-center justify-center rounded"
            >
              <component
                :is="getIcon(FIELD_TYPE_CONFIG[field.type as FormFieldType].icon)"
                class="h-4 w-4"
              />
            </div>

            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2">
                <span class="truncate text-sm font-medium">
                  {{ getFieldLabel(field) }}
                </span>
                <Badge
                  v-if="field.required"
                  variant="secondary"
                  class="shrink-0 text-xs"
                >
                  {{ t('forms.builder.required') }}
                </Badge>
              </div>
              <div class="text-muted-foreground truncate text-xs">
                {{ getFieldDescription(field) }}
              </div>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              class="h-7 w-7 shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
              @click.stop="emit('delete', field.id)"
            >
              <Trash2 class="text-destructive h-4 w-4" />
            </Button>
          </div>
        </template>
      </draggable>
    </template>

    <Empty
      v-else
      class="py-8"
    >
      <template #icon>
        <FileText class="text-muted-foreground h-10 w-10" />
      </template>
      <template #title>
        {{ t('forms.builder.noFields') }}
      </template>
      <template #description>
        {{ t('forms.builder.noFieldsDescription') }}
      </template>
    </Empty>
  </div>
</template>
