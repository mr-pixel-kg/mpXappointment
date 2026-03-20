<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  Lock,
  CalendarCheck,
  UserCircle,
  ClipboardCheck,
  FileText,
  Calendar,
  Clock,
  Timer,
  User,
  Mail,
  Phone,
  ChevronRight,
  Settings2,
  EyeOff,
  Eye,
} from 'lucide-vue-next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { TemplateStepType, FIELD_TYPE_CONFIG, type FormStep } from '@/types';
import {
  TEMPLATE_DEFINITIONS,
  getTemplateFieldDefinition,
  generateTemplateFields,
} from '@/lib/form-templates';
import TemplateFieldEditor from './TemplateFieldEditor.vue';

const props = defineProps<{
  step: FormStep;
}>();

const emit = defineEmits<{
  'update:step': [step: FormStep];
}>();

const { t } = useI18n();

const selectedFieldId = ref<string | null>(null);
const isSheetOpen = ref(false);

const templateType = computed(() => props.step.templateType);
const definition = computed(() =>
  templateType.value ? TEMPLATE_DEFINITIONS[templateType.value] : undefined,
);

const visibleFields = computed(() => {
  if (!definition.value) return [];
  return definition.value.fields.filter((fd) => !fd.isInternal);
});

function getTemplateIcon(type: TemplateStepType) {
  switch (type) {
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

function getFieldIcon(fieldId: string) {
  const icons: Record<string, typeof Calendar> = {
    date: Calendar,
    time: Clock,
    duration: Timer,
    first_name: User,
    last_name: User,
    email: Mail,
    phone: Phone,
  };
  return icons[fieldId] || FileText;
}

function openFieldEditor(fieldId: string) {
  selectedFieldId.value = fieldId;
  isSheetOpen.value = true;
}

function handleStepUpdate(updatedStep: FormStep) {
  emit('update:step', updatedStep);
}

function toggleOptionalField(fieldId: string, enabled: boolean) {
  if (!templateType.value) return;

  const enabledKey = `${fieldId}Enabled`;
  const newConfig = {
    ...props.step.templateConfig,
    [enabledKey]: enabled,
  };

  const newFields = generateTemplateFields(templateType.value, newConfig);

  emit('update:step', {
    ...props.step,
    templateConfig: newConfig,
    fields: newFields,
  });
}

function isFieldEnabled(fieldId: string): boolean {
  const enabledKey = `${fieldId}Enabled`;
  return props.step.templateConfig?.[enabledKey] !== false;
}

function hasEditableProperties(fieldId: string): boolean {
  if (!templateType.value) return false;
  const fieldDef = getTemplateFieldDefinition(templateType.value, fieldId);
  if (!fieldDef) return false;

  const perms = fieldDef.editPermissions;
  return Boolean(
    perms.label ||
      perms.description ||
      perms.placeholder ||
      perms.required ||
      perms.options ||
      perms.defaultValue,
  );
}
</script>

<template>
  <Card
    v-if="definition && templateType"
    class="border-primary/20 bg-primary/5"
  >
    <CardHeader>
      <div class="flex items-start justify-between">
        <div class="flex items-center gap-3">
          <div
            class="bg-primary/10 text-primary flex h-12 w-12 items-center justify-center rounded-lg"
          >
            <component
              :is="getTemplateIcon(templateType)"
              class="h-6 w-6"
            />
          </div>
          <div>
            <CardTitle class="flex items-center gap-2">
              {{ t(definition.labelKey) }}
              <Badge
                variant="secondary"
                class="text-xs"
              >
                <Lock class="mr-1 h-3 w-3" />
                {{ t('forms.builder.templateBadge') }}
              </Badge>
            </CardTitle>
            <CardDescription class="mt-1">
              {{ t(definition.descriptionKey) }}
            </CardDescription>
          </div>
        </div>
      </div>
    </CardHeader>
    <CardContent class="space-y-4">
      <Alert>
        <Settings2 class="h-4 w-4" />
        <AlertDescription>
          {{ t('forms.builder.templateConfigInfo') }}
        </AlertDescription>
      </Alert>

      <div
        v-if="visibleFields.length > 0"
        class="space-y-2"
      >
        <div class="text-muted-foreground text-xs font-medium tracking-wide uppercase">
          {{ t('forms.builder.templateFields') }}
        </div>
        <div class="space-y-2">
          <div
            v-for="fieldDef in visibleFields"
            :key="fieldDef.field.id"
            class="bg-background rounded-md border"
          >
            <div class="flex items-center gap-3 p-3">
              <component
                :is="getFieldIcon(fieldDef.field.id)"
                class="text-muted-foreground h-4 w-4 shrink-0"
              />
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-2">
                  <span class="text-sm font-medium">
                    {{
                      step.fields?.find((f) => f.id === fieldDef.field.id)?.label ||
                        fieldDef.field.label
                    }}
                  </span>
                  <Badge
                    variant="outline"
                    class="text-xs"
                  >
                    {{ t(FIELD_TYPE_CONFIG[fieldDef.field.type].labelKey) }}
                  </Badge>
                  <Badge
                    v-if="
                      step.fields?.find((f) => f.id === fieldDef.field.id)?.required ??
                        fieldDef.field.required
                    "
                    variant="secondary"
                    class="text-destructive text-xs"
                  >
                    {{ t('forms.builder.required') }}
                  </Badge>
                </div>
                <p
                  v-if="step.fields?.find((f) => f.id === fieldDef.field.id)?.description"
                  class="text-muted-foreground mt-0.5 truncate text-xs"
                >
                  {{ step.fields?.find((f) => f.id === fieldDef.field.id)?.description }}
                </p>
              </div>

              <div
                v-if="fieldDef.isOptional"
                class="flex items-center gap-2"
              >
                <Switch
                  :model-value="isFieldEnabled(fieldDef.field.id)"
                  @update:model-value="toggleOptionalField(fieldDef.field.id, $event)"
                />
                <component
                  :is="isFieldEnabled(fieldDef.field.id) ? Eye : EyeOff"
                  class="text-muted-foreground h-4 w-4"
                />
              </div>

              <Button
                v-if="hasEditableProperties(fieldDef.field.id) && isFieldEnabled(fieldDef.field.id)"
                variant="ghost"
                size="sm"
                class="shrink-0"
                @click="openFieldEditor(fieldDef.field.id)"
              >
                {{ t('forms.builder.configure') }}
                <ChevronRight class="ml-1 h-4 w-4" />
              </Button>
            </div>

            <div
              v-if="
                fieldDef.editPermissions.options &&
                  isFieldEnabled(fieldDef.field.id) &&
                  step.fields?.find((f) => f.id === fieldDef.field.id)?.options
              "
              class="border-t px-3 py-2"
            >
              <div class="flex flex-wrap gap-1">
                <Badge
                  v-for="option in step.fields?.find((f) => f.id === fieldDef.field.id)?.options"
                  :key="option.value"
                  variant="outline"
                  class="text-xs"
                >
                  {{ option.label || option.value }}
                </Badge>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div
        v-if="templateType === TemplateStepType.DATE_TIME_SELECT"
        class="text-muted-foreground text-sm"
      >
        <p>{{ t('forms.builder.templates.dateTimeSelect.integrationNote') }}</p>
      </div>

      <div
        v-if="templateType === TemplateStepType.SUMMARY"
        class="text-muted-foreground text-sm"
      >
        <p>{{ t('forms.builder.templates.summary.displayNote') }}</p>
      </div>
    </CardContent>

    <Sheet v-model:open="isSheetOpen">
      <SheetContent class="overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{{ t('forms.builder.templateField.configureField') }}</SheetTitle>
          <SheetDescription>
            {{ t('forms.builder.templateField.configureFieldDescription') }}
          </SheetDescription>
        </SheetHeader>
        <div
          v-if="selectedFieldId"
          class="grid flex-1 auto-rows-min gap-6 px-4"
        >
          <TemplateFieldEditor
            :step="step"
            :field-id="selectedFieldId"
            @update:step="handleStepUpdate"
          />
        </div>
        <SheetFooter>
          <SheetClose as-child>
            <Button variant="outline">
              {{ t('common.actions.close') }}
            </Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  </Card>
</template>
