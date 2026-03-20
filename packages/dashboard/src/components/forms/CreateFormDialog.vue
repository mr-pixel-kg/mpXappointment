<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { toTypedSchema } from '@vee-validate/zod';
import { Form as VeeForm, Field as VeeField } from 'vee-validate';
import { useI18n } from 'vue-i18n';
import { z } from 'zod';
import { Loader2, Pipette, Check, ChevronsUpDown, X, Tag } from 'lucide-vue-next';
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
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { getContrastColor } from '@/utils/color';
import { useTags } from '@/composables/useTags';
import { FormVisibility, TagScope, type CreateFormDto } from '@/types';

const { t } = useI18n();

const props = defineProps<{
  open: boolean;
  loading?: boolean;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  submit: [data: CreateFormDto];
}>();

const formKey = ref(0);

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

const selectedTagIds = ref<string[]>([]);
const tagsOpen = ref(false);

const { tags: availableTags, fetchTags } = useTags();

const applicableTags = computed(() =>
  availableTags.value.filter((tag) => tag.scope === null || tag.scope === TagScope.FORM),
);

function removeTag(tagId: string) {
  selectedTagIds.value = selectedTagIds.value.filter((id) => id !== tagId);
}

onMounted(() => {
  fetchTags();
});

const schema = computed(() =>
  z.object({
    name: z
      .string()
      .min(1, t('forms.validation.nameRequired'))
      .max(100, t('forms.validation.nameMaxLength')),
    description: z.string().max(500, t('forms.validation.descriptionMaxLength')).optional(),
    visibility: z.enum([FormVisibility.PRIVATE, FormVisibility.ORGANIZATION]),
  }),
);

const validationSchema = computed(() => toTypedSchema(schema.value));

const initialValues = {
  name: '',
  description: '',
  visibility: FormVisibility.PRIVATE,
};

function onSubmit(values: { name?: string; description?: string; visibility?: string }) {
  emit('submit', {
    name: values.name!,
    description: values.description || undefined,
    color: selectedColor.value,
    visibility: values.visibility as FormVisibility,
    tagIds: selectedTagIds.value.length > 0 ? selectedTagIds.value : undefined,
  });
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
      selectedTagIds.value = [];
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
        <DialogTitle>{{ t('forms.create.title') }}</DialogTitle>
        <DialogDescription>{{ t('forms.create.description') }}</DialogDescription>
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
              <FieldLabel for="form-name">
                {{ t('forms.create.nameLabel') }}
              </FieldLabel>
              <Input
                id="form-name"
                type="text"
                :model-value="value ?? ''"
                :placeholder="t('forms.create.namePlaceholder')"
                :disabled="props.loading"
                :aria-invalid="!!errors.length"
                @update:model-value="handleChange"
                @blur="handleBlur"
              />
              <FieldDescription>{{ t('forms.create.nameDescription') }}</FieldDescription>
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
              <FieldLabel for="form-description">
                {{ t('forms.create.descriptionLabel') }}
              </FieldLabel>
              <Textarea
                id="form-description"
                :model-value="value ?? ''"
                :placeholder="t('forms.create.descriptionPlaceholder')"
                :disabled="props.loading"
                :aria-invalid="!!errors.length"
                rows="3"
                @update:model-value="handleChange"
                @blur="handleBlur"
              />
              <FieldDescription>{{ t('forms.create.descriptionDescription') }}</FieldDescription>
              <FieldError
                v-if="errors.length"
                :errors="errors"
              />
            </Field>
          </VeeField>

          <Field>
            <FieldLabel>{{ t('forms.create.colorLabel') }}</FieldLabel>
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
                :disabled="props.loading"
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
                  :disabled="props.loading"
                  @input="handleCustomColorChange"
                >
              </label>
            </div>
            <FieldDescription>{{ t('forms.create.colorDescription') }}</FieldDescription>
          </Field>

          <Field>
            <FieldLabel>{{ t('forms.settings.generalForm.tags') }}</FieldLabel>
            <Popover v-model:open="tagsOpen">
              <PopoverTrigger as-child>
                <Button
                  variant="outline"
                  role="combobox"
                  :aria-expanded="tagsOpen"
                  :disabled="props.loading"
                  class="w-full justify-between"
                >
                  <span class="flex items-center gap-2 truncate">
                    <Tag class="h-4 w-4 shrink-0 opacity-50" />
                    <span class="truncate">
                      {{ t('forms.settings.generalForm.tagsPlaceholder') }}
                    </span>
                  </span>
                  <ChevronsUpDown class="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                class="w-full p-0 sm:w-80"
                align="start"
              >
                <Command
                  multiple
                  :model-value="selectedTagIds"
                  @update:model-value="(val) => (selectedTagIds = val as string[])"
                >
                  <CommandInput :placeholder="t('forms.settings.generalForm.tagsSearch')" />
                  <CommandList class="max-h-60">
                    <CommandEmpty>{{ t('forms.settings.generalForm.tagsEmpty') }}</CommandEmpty>
                    <CommandGroup>
                      <CommandItem
                        v-for="tag in applicableTags"
                        :key="tag.id"
                        :value="tag.id"
                      >
                        <Check
                          class="mr-2 h-4 w-4"
                          :class="selectedTagIds.includes(tag.id) ? 'opacity-100' : 'opacity-0'"
                        />
                        <Badge
                          class="mr-2"
                          :style="{
                            backgroundColor: tag.color || '#6b7280',
                            color: getContrastColor(tag.color),
                            borderColor: tag.color || '#6b7280',
                          }"
                        >
                          {{ tag.name }}
                        </Badge>
                      </CommandItem>
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
            <div
              v-if="selectedTagIds.length > 0"
              class="mt-2 flex flex-wrap gap-1.5"
            >
              <Badge
                v-for="tagId in selectedTagIds"
                :key="tagId"
                :style="{
                  backgroundColor: applicableTags.find((t) => t.id === tagId)?.color || '#6b7280',
                  color: getContrastColor(
                    applicableTags.find((t) => t.id === tagId)?.color ?? null,
                  ),
                  borderColor: applicableTags.find((t) => t.id === tagId)?.color || '#6b7280',
                }"
                class="cursor-pointer gap-1"
                @click="removeTag(tagId)"
              >
                {{ applicableTags.find((t) => t.id === tagId)?.name ?? tagId }}
                <X class="h-3 w-3" />
              </Badge>
            </div>
            <FieldDescription>
              {{ t('forms.settings.generalForm.tagsDescription') }}
            </FieldDescription>
          </Field>

          <VeeField
            v-slot="{ value, handleChange, errors }"
            name="visibility"
          >
            <Field :data-invalid="!!errors.length">
              <FieldLabel for="form-visibility">
                {{ t('forms.create.visibilityLabel') }}
              </FieldLabel>
              <Select
                :model-value="value"
                :disabled="props.loading"
                @update:model-value="handleChange"
              >
                <SelectTrigger id="form-visibility">
                  <SelectValue :placeholder="t('forms.create.visibilityPlaceholder')" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem :value="FormVisibility.PRIVATE">
                    {{ t('forms.visibility.private') }}
                  </SelectItem>
                  <SelectItem :value="FormVisibility.ORGANIZATION">
                    {{ t('forms.visibility.organization') }}
                  </SelectItem>
                </SelectContent>
              </Select>
              <FieldDescription>{{ t('forms.create.visibilityDescription') }}</FieldDescription>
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
            :disabled="props.loading"
            @click="close"
          >
            {{ t('common.actions.cancel') }}
          </Button>
          <Button
            type="submit"
            :disabled="!meta.dirty || props.loading"
          >
            <Loader2
              v-if="props.loading"
              class="mr-2 h-4 w-4 animate-spin"
            />
            {{ props.loading ? t('common.status.creating') : t('forms.create.submit') }}
          </Button>
        </div>
      </VeeForm>
    </DialogContent>
  </Dialog>
</template>
