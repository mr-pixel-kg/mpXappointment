<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import draggable from 'vuedraggable';
import {
  Plus,
  Trash2,
  GripVertical,
  CalendarCheck,
  UserCircle,
  ClipboardCheck,
  FileText,
  Lock,
} from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { FormStepType, TemplateStepType, TEMPLATE_STEP_CONFIG, type FormStep } from '@/types';

const props = defineProps<{
  steps: FormStep[];
  selectedIndex: number;
}>();

const emit = defineEmits<{
  select: [index: number];
  delete: [index: number];
  reorder: [steps: FormStep[]];
  add: [];
}>();

const { t } = useI18n();

const localSteps = computed({
  get: () => props.steps,
  set: (value) => emit('reorder', value),
});

function getTemplateIcon(templateType: TemplateStepType) {
  switch (templateType) {
    case TemplateStepType.DATE_TIME_SELECT:
      return CalendarCheck;
    case TemplateStepType.CONTACT_INFO:
      return UserCircle;
    case TemplateStepType.SUMMARY:
      return ClipboardCheck;
    default:
      return FileText;
  }
}

function getStepLabel(step: FormStep): string {
  if (step.type === FormStepType.TEMPLATE && step.templateType) {
    const config = TEMPLATE_STEP_CONFIG[step.templateType];
    return t(config.labelKey);
  }
  return step.title || t('forms.builder.untitledStep');
}

function getFieldCount(step: FormStep): number {
  if (step.type === FormStepType.TEMPLATE && step.templateType) {
    return TEMPLATE_STEP_CONFIG[step.templateType].collectedFields.length;
  }
  return step.fields?.length || 0;
}
</script>

<template>
  <div class="space-y-2">
    <div class="text-muted-foreground text-xs font-medium tracking-wide uppercase">
      {{ t('forms.builder.steps') }}
    </div>

    <draggable
      v-model="localSteps"
      item-key="id"
      handle=".drag-handle"
      ghost-class="opacity-50"
      class="space-y-1"
    >
      <template #item="{ element: step, index }">
        <div
          :class="
            cn(
              'group flex cursor-pointer items-center gap-2 rounded-md border p-2 transition-colors',
              selectedIndex === index
                ? 'border-primary bg-primary/5'
                : 'hover:bg-muted/50 border-transparent',
            )
          "
          @click="emit('select', index)"
        >
          <div
            class="drag-handle text-muted-foreground cursor-grab opacity-0 transition-opacity group-hover:opacity-100"
          >
            <GripVertical class="h-4 w-4" />
          </div>

          <div
            :class="
              cn(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded',
                step.type === FormStepType.TEMPLATE
                  ? 'bg-primary/10 text-primary'
                  : 'bg-muted text-muted-foreground',
              )
            "
          >
            <component
              :is="
                step.type === FormStepType.TEMPLATE && step.templateType
                  ? getTemplateIcon(step.templateType)
                  : FileText
              "
              class="h-4 w-4"
            />
          </div>

          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-1">
              <span class="truncate text-sm font-medium">
                {{ getStepLabel(step) }}
              </span>
              <Lock
                v-if="step.type === FormStepType.TEMPLATE"
                class="text-muted-foreground h-3 w-3 shrink-0"
              />
            </div>
            <div class="text-muted-foreground text-xs">
              {{ t('forms.builder.fieldCount', { count: getFieldCount(step) }) }}
            </div>
          </div>

          <Badge
            variant="secondary"
            class="shrink-0 text-xs"
          >
            {{ index + 1 }}
          </Badge>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            class="h-6 w-6 shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
            @click.stop="emit('delete', index)"
          >
            <Trash2 class="text-destructive h-3 w-3" />
          </Button>
        </div>
      </template>
    </draggable>

    <Button
      type="button"
      variant="outline"
      class="w-full"
      size="sm"
      @click="emit('add')"
    >
      <Plus class="mr-2 h-4 w-4" />
      {{ t('forms.builder.addStep') }}
    </Button>
  </div>
</template>
