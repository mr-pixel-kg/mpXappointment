<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { toTypedSchema } from '@vee-validate/zod';
import { Form as VeeForm, Field as VeeField } from 'vee-validate';
import { useI18n } from 'vue-i18n';
import { z } from 'zod';
import { toast } from 'vue-sonner';
import { Loader2, Pipette } from 'lucide-vue-next';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { CalendarVisibility, type CreateCalendarDto } from '@/types';
import { calendarsApi } from '@/api/calendars.api';
import { getApiErrorMessage } from '@/utils/error';

const { t } = useI18n();

const props = defineProps<{
  open: boolean;
  organizationId: string;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  created: [];
}>();

const formKey = ref(0);
const isCreating = ref(false);

const PRESET_COLORS: string[] = [
  '#ef4444',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#14b8a6',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
  '#6b7280',
];

const DEFAULT_COLOR = '#3b82f6';

const selectedColor = ref<string>(PRESET_COLORS[5] ?? DEFAULT_COLOR);

const isCustomColor = computed(() => !PRESET_COLORS.includes(selectedColor.value));

function handleCustomColorChange(event: Event) {
  const input = event.target as HTMLInputElement;
  selectedColor.value = input.value;
}

const schema = computed(() =>
  z.object({
    name: z
      .string()
      .min(1, t('calendars.validation.nameRequired'))
      .max(100, t('calendars.validation.nameMaxLength')),
    description: z.string().max(500, t('calendars.validation.descriptionMaxLength')).optional(),
    visibility: z.enum([CalendarVisibility.PRIVATE, CalendarVisibility.ORGANIZATION]),
  }),
);

const validationSchema = computed(() => toTypedSchema(schema.value));

const initialValues = {
  name: '',
  description: '',
  visibility: CalendarVisibility.PRIVATE,
};

async function onSubmit(values: { name?: string; description?: string; visibility?: string }) {
  isCreating.value = true;
  try {
    const payload: CreateCalendarDto = {
      name: values.name!,
      description: values.description || undefined,
      color: selectedColor.value,
      visibility: values.visibility as CalendarVisibility,
    };
    await calendarsApi.create(props.organizationId, payload);
    toast.success(t('admin.calendars.create.success'));
    emit('created');
    emit('update:open', false);
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('admin.calendars.create.error')));
  } finally {
    isCreating.value = false;
  }
}

function close() {
  emit('update:open', false);
}

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) {
      formKey.value++;
      selectedColor.value = PRESET_COLORS[5] ?? DEFAULT_COLOR;
    }
  },
);
</script>

<template>
  <Dialog
    :open="open"
    @update:open="close"
  >
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{{ t('calendars.create.title') }}</DialogTitle>
        <DialogDescription>{{ t('calendars.create.description') }}</DialogDescription>
      </DialogHeader>

      <VeeForm
        :key="formKey"
        v-slot="{ meta }"
        :validation-schema="validationSchema"
        :initial-values="initialValues"
        @submit="onSubmit"
      >
        <FieldGroup class="gap-4 py-4">
          <VeeField
            v-slot="{ value, handleChange, handleBlur, errors }"
            name="name"
          >
            <Field :data-invalid="!!errors.length">
              <FieldLabel for="admin-calendar-name">
                {{ t('calendars.create.nameLabel') }}
              </FieldLabel>
              <Input
                id="admin-calendar-name"
                type="text"
                :model-value="value ?? ''"
                :placeholder="t('calendars.create.namePlaceholder')"
                :disabled="isCreating"
                :aria-invalid="!!errors.length"
                @update:model-value="handleChange"
                @blur="handleBlur"
              />
              <FieldDescription>{{ t('calendars.create.nameDescription') }}</FieldDescription>
              <FieldError
                v-if="errors.length"
                :errors="errors"
              />
            </Field>
          </VeeField>

          <VeeField
            v-slot="{ value, handleChange, handleBlur, errors }"
            name="description"
          >
            <Field :data-invalid="!!errors.length">
              <FieldLabel for="admin-calendar-description">
                {{ t('calendars.create.descriptionLabel') }}
              </FieldLabel>
              <Textarea
                id="admin-calendar-description"
                :model-value="value ?? ''"
                :placeholder="t('calendars.create.descriptionPlaceholder')"
                :disabled="isCreating"
                :aria-invalid="!!errors.length"
                rows="3"
                @update:model-value="handleChange"
                @blur="handleBlur"
              />
              <FieldDescription>
                {{ t('calendars.create.descriptionDescription') }}
              </FieldDescription>
              <FieldError
                v-if="errors.length"
                :errors="errors"
              />
            </Field>
          </VeeField>

          <Field>
            <FieldLabel>{{ t('calendars.create.colorLabel') }}</FieldLabel>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="color in PRESET_COLORS"
                :key="color"
                type="button"
                class="h-8 w-8 rounded-full border-2 transition-all"
                :class="[
                  selectedColor === color
                    ? 'border-foreground scale-110'
                    : 'border-transparent hover:scale-105',
                ]"
                :style="{ backgroundColor: color }"
                :disabled="isCreating"
                @click="selectedColor = color"
              />
              <label
                class="relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-2 transition-all"
                :class="[
                  isCustomColor
                    ? 'border-foreground scale-110'
                    : 'border-muted-foreground/50 hover:scale-105',
                ]"
                :style="isCustomColor ? { backgroundColor: selectedColor } : {}"
              >
                <Pipette
                  v-if="!isCustomColor"
                  class="text-muted-foreground h-4 w-4"
                />
                <input
                  type="color"
                  class="absolute h-0 w-0 opacity-0"
                  :value="selectedColor"
                  :disabled="isCreating"
                  @input="handleCustomColorChange"
                >
              </label>
            </div>
            <FieldDescription>{{ t('calendars.create.colorDescription') }}</FieldDescription>
          </Field>

          <VeeField
            v-slot="{ value, handleChange, errors }"
            name="visibility"
          >
            <Field :data-invalid="!!errors.length">
              <FieldLabel for="admin-calendar-visibility">
                {{ t('calendars.create.visibilityLabel') }}
              </FieldLabel>
              <Select
                :model-value="value"
                :disabled="isCreating"
                @update:model-value="handleChange"
              >
                <SelectTrigger id="admin-calendar-visibility">
                  <SelectValue :placeholder="t('calendars.create.visibilityPlaceholder')" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem :value="CalendarVisibility.PRIVATE">
                    {{ t('calendars.visibility.private') }}
                  </SelectItem>
                  <SelectItem :value="CalendarVisibility.ORGANIZATION">
                    {{ t('calendars.visibility.organization') }}
                  </SelectItem>
                </SelectContent>
              </Select>
              <FieldDescription>{{ t('calendars.create.visibilityDescription') }}</FieldDescription>
              <FieldError
                v-if="errors.length"
                :errors="errors"
              />
            </Field>
          </VeeField>
        </FieldGroup>

        <div class="flex justify-end gap-3 pt-4">
          <Button
            type="button"
            variant="outline"
            :disabled="isCreating"
            @click="close"
          >
            {{ t('common.actions.cancel') }}
          </Button>
          <Button
            type="submit"
            :disabled="!meta.dirty || isCreating"
          >
            <Loader2
              v-if="isCreating"
              class="mr-2 h-4 w-4 animate-spin"
            />
            {{ isCreating ? t('common.status.creating') : t('calendars.create.submit') }}
          </Button>
        </div>
      </VeeForm>
    </DialogContent>
  </Dialog>
</template>
