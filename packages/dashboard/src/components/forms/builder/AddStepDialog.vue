<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  CalendarCheck,
  CalendarRange,
  UserCircle,
  ClipboardCheck,
  FileText,
} from 'lucide-vue-next';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field, FieldLabel, FieldDescription } from '@/components/ui/field';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { FormStepType, TemplateStepType, TEMPLATE_STEP_CONFIG, type FormStep } from '@/types';
import { TEMPLATE_DEFINITIONS, generateTemplateFields } from '@/lib/form-templates';

defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  add: [step: FormStep];
}>();

const { t } = useI18n();

const activeTab = ref<'custom' | 'template'>('custom');
const customStepTitle = ref('');
const selectedTemplate = ref<TemplateStepType | null>(null);

function generateId(): string {
  return `step_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

function getTemplateIcon(type: TemplateStepType) {
  switch (type) {
    case TemplateStepType.DATE_TIME_SELECT:
      return CalendarCheck;
    case TemplateStepType.DATE_RANGE_SELECT:
      return CalendarRange;
    case TemplateStepType.CONTACT_INFO:
      return UserCircle;
    case TemplateStepType.SUMMARY:
      return ClipboardCheck;
    default:
      return FileText;
  }
}

function handleAddCustomStep() {
  if (!customStepTitle.value.trim()) return;

  const step: FormStep = {
    id: generateId(),
    type: FormStepType.CUSTOM,
    title: customStepTitle.value.trim(),
    fields: [],
  };

  emit('add', step);
  resetForm();
}

function handleAddTemplateStep() {
  if (!selectedTemplate.value) return;

  const definition = TEMPLATE_DEFINITIONS[selectedTemplate.value];
  const fields = generateTemplateFields(selectedTemplate.value, definition.defaultConfig);

  const step: FormStep = {
    id: generateId(),
    type: FormStepType.TEMPLATE,
    templateType: selectedTemplate.value,
    templateConfig: { ...definition.defaultConfig },
    fields: fields,
    title: t(definition.labelKey),
  };

  emit('add', step);
  resetForm();
}

function resetForm() {
  customStepTitle.value = '';
  selectedTemplate.value = null;
  activeTab.value = 'custom';
}

function handleOpenChange(value: boolean) {
  if (!value) {
    resetForm();
  }
  emit('update:open', value);
}
</script>

<template>
  <Dialog
    :open="open"
    @update:open="handleOpenChange"
  >
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{{ t('forms.builder.addStepDialog.title') }}</DialogTitle>
        <DialogDescription>
          {{ t('forms.builder.addStepDialog.description') }}
        </DialogDescription>
      </DialogHeader>

      <Tabs
        v-model="activeTab"
        class="mt-4"
      >
        <TabsList class="grid w-full grid-cols-2">
          <TabsTrigger value="custom">
            {{ t('forms.builder.addStepDialog.customTab') }}
          </TabsTrigger>
          <TabsTrigger value="template">
            {{ t('forms.builder.addStepDialog.templateTab') }}
          </TabsTrigger>
        </TabsList>

        <TabsContent
          value="custom"
          class="space-y-4 pt-4"
        >
          <Field>
            <FieldLabel>{{ t('forms.builder.addStepDialog.stepTitle') }}</FieldLabel>
            <Input
              v-model="customStepTitle"
              :placeholder="t('forms.builder.addStepDialog.stepTitlePlaceholder')"
              @keydown.enter="handleAddCustomStep"
            />
            <FieldDescription>
              {{ t('forms.builder.addStepDialog.stepTitleDescription') }}
            </FieldDescription>
          </Field>

          <Button
            type="button"
            class="w-full"
            :disabled="!customStepTitle.trim()"
            @click="handleAddCustomStep"
          >
            {{ t('forms.builder.addStepDialog.addCustom') }}
          </Button>
        </TabsContent>

        <TabsContent
          value="template"
          class="space-y-4 pt-4"
        >
          <div class="grid gap-3">
            <Card
              v-for="templateType in Object.values(TemplateStepType)"
              :key="templateType"
              :class="[
                'cursor-pointer transition-colors',
                selectedTemplate === templateType
                  ? 'border-primary ring-primary ring-1'
                  : 'hover:bg-muted/50',
              ]"
              @click="selectedTemplate = templateType"
            >
              <CardContent class="flex items-start gap-3">
                <div
                  class="bg-primary/10 text-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
                >
                  <component
                    :is="getTemplateIcon(templateType)"
                    class="h-5 w-5"
                  />
                </div>
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-2">
                    <span class="font-medium">
                      {{ t(TEMPLATE_STEP_CONFIG[templateType].labelKey) }}
                    </span>
                    <Badge
                      variant="secondary"
                      class="text-xs"
                    >
                      {{ t('forms.builder.templateBadge') }}
                    </Badge>
                  </div>
                  <p class="text-muted-foreground mt-1 text-sm">
                    {{ t(TEMPLATE_STEP_CONFIG[templateType].descriptionKey) }}
                  </p>
                  <div class="mt-2 flex flex-wrap gap-1">
                    <Badge
                      v-for="field in TEMPLATE_STEP_CONFIG[templateType].collectedFields"
                      :key="field"
                      variant="outline"
                      class="text-xs"
                    >
                      {{ field }}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Button
            type="button"
            class="w-full"
            :disabled="!selectedTemplate"
            @click="handleAddTemplateStep"
          >
            {{ t('forms.builder.addStepDialog.addTemplate') }}
          </Button>
        </TabsContent>
      </Tabs>
    </DialogContent>
  </Dialog>
</template>
