<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { toTypedSchema } from '@vee-validate/zod';
import { useForm, Field as VeeField } from 'vee-validate';
import { useI18n } from 'vue-i18n';
import { z } from 'zod';
import { Loader2, Pipette, Check, ChevronsUpDown, X, Tag } from 'lucide-vue-next';
import { useTags } from '@/composables/useTags';
import { TagScope } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { getContrastColor } from '@/utils/color';
import { FormVisibility, type UpdateFormDto } from '@/types';
import FormBrowserTitleField from './FormBrowserTitleField.vue';

const { t } = useI18n();

const optionalField = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((val) => (val === '' || val === undefined ? undefined : val), schema.optional());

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

const slugTouched = ref(false);

const schema = computed(() =>
  z.object({
    name: optionalField(
      z
        .string()
        .min(1, t('forms.validation.nameRequired'))
        .max(100, t('forms.validation.nameMaxLength')),
    ),
    slug: optionalField(
      z
        .string()
        .min(1, t('forms.validation.slugMinLength'))
        .max(100, t('forms.validation.slugMaxLength'))
        .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, t('forms.validation.slugFormat')),
    ),
    description: optionalField(z.string().max(500, t('forms.validation.descriptionMaxLength'))),
    browserTitle: optionalField(z.string().max(500)),
    visibility: z.enum([FormVisibility.PRIVATE, FormVisibility.ORGANIZATION]).optional(),
    isActive: z.boolean().optional(),
    stepper: z.boolean().optional(),
  }),
);

const props = defineProps<{
  currentValues: {
    name: string;
    slug: string;
    description: string;
    color: string;
    visibility: FormVisibility;
    isActive: boolean;
    browserTitle: string;
    stepper: boolean;
    tagIds: string[];
  };
  isOwner?: boolean;
  isLoading?: boolean;
}>();

const emit = defineEmits<{
  submit: [data: UpdateFormDto];
}>();

const validationSchema = computed(() => toTypedSchema(schema.value));

const selectedColor = ref<string>(props.currentValues.color || PRESET_COLORS[5] || DEFAULT_COLOR);
const selectedVisibility = ref(props.currentValues.visibility);
const isActive = ref(props.currentValues.isActive);
const browserTitle = ref<string>(props.currentValues.browserTitle || '');
const stepper = ref(props.currentValues.stepper);
const selectedTagIds = ref<string[]>([...props.currentValues.tagIds]);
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

const isCustomColor = computed(() => !PRESET_COLORS.includes(selectedColor.value));

function handleCustomColorChange(event: Event) {
  const input = event.target as HTMLInputElement;
  selectedColor.value = input.value;
}

const { handleSubmit, resetForm, meta, values, setFieldValue } = useForm({
  validationSchema,
  initialValues: {
    name: props.currentValues.name,
    slug: props.currentValues.slug,
    description: props.currentValues.description,
    browserTitle: props.currentValues.browserTitle || undefined,
    visibility: undefined,
    isActive: undefined,
    stepper: undefined,
  },
});

watch(
  () => props.currentValues,
  (newValues) => {
    selectedColor.value = newValues.color || PRESET_COLORS[5] || DEFAULT_COLOR;
    selectedVisibility.value = newValues.visibility;
    isActive.value = newValues.isActive;
    browserTitle.value = newValues.browserTitle || '';
    stepper.value = newValues.stepper;
    selectedTagIds.value = [...newValues.tagIds];
    resetForm({
      values: {
        name: newValues.name,
        slug: newValues.slug,
        description: newValues.description,
        browserTitle: newValues.browserTitle || undefined,
        visibility: undefined,
        isActive: undefined,
        stepper: undefined,
      },
    });
  },
);

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

watch(
  () => values.name,
  (newName) => {
    if (!slugTouched.value && newName) {
      setFieldValue('slug', generateSlug(newName as string));
    }
  },
);

function handleSlugInput(value: string | number, handleChange: (val: string | undefined) => void) {
  slugTouched.value = true;
  const sanitized = String(value)
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '');
  handleChange(sanitized || undefined);
}

const hasChanges = computed(() => {
  return (
    meta.value.dirty ||
    selectedColor.value !== props.currentValues.color ||
    selectedVisibility.value !== props.currentValues.visibility ||
    isActive.value !== props.currentValues.isActive ||
    browserTitle.value !== (props.currentValues.browserTitle || '') ||
    stepper.value !== props.currentValues.stepper ||
    JSON.stringify([...selectedTagIds.value].sort()) !==
      JSON.stringify([...props.currentValues.tagIds].sort())
  );
});

const onSubmit = handleSubmit((formValues) => {
  const data: UpdateFormDto = {};

  if (formValues.name && formValues.name !== props.currentValues.name) data.name = formValues.name;
  if (formValues.slug && formValues.slug !== props.currentValues.slug) data.slug = formValues.slug;
  if (
    formValues.description !== undefined &&
    formValues.description !== props.currentValues.description
  )
    data.description = formValues.description;
  if (selectedColor.value !== props.currentValues.color) data.color = selectedColor.value;
  if (selectedVisibility.value !== props.currentValues.visibility)
    data.visibility = selectedVisibility.value;
  if (isActive.value !== props.currentValues.isActive) data.isActive = isActive.value;
  if (browserTitle.value !== (props.currentValues.browserTitle || ''))
    data.browserTitle = browserTitle.value || undefined;
  if (stepper.value !== props.currentValues.stepper) data.stepper = stepper.value;
  if (
    JSON.stringify([...selectedTagIds.value].sort()) !==
    JSON.stringify([...props.currentValues.tagIds].sort())
  )
    data.tagIds = selectedTagIds.value;

  emit('submit', data);
});

defineExpose({ reset: resetForm });
</script>

<template>
  <form
    class="flex flex-col"
    @submit="onSubmit"
  >
    <FieldGroup class="gap-6">
      <VeeField
        v-slot="{ value, handleChange, handleBlur, errors }"
        name="name"
      >
        <Field :data-invalid="!!errors.length">
          <FieldLabel for="form-name">
            {{ t('forms.settings.generalForm.name') }}
          </FieldLabel>
          <Input
            id="form-name"
            type="text"
            :model-value="value ?? ''"
            :disabled="props.isLoading"
            :aria-invalid="!!errors.length"
            @update:model-value="(val) => handleChange(val || undefined)"
            @blur="handleBlur"
          />
          <FieldDescription>{{ t('forms.settings.generalForm.nameDescription') }}</FieldDescription>
          <FieldError
            v-if="errors.length"
            :errors="errors"
          />
        </Field>
      </VeeField>

      <VeeField
        v-slot="{ value, handleChange, handleBlur, errors }"
        name="slug"
      >
        <Field :data-invalid="!!errors.length">
          <FieldLabel for="form-slug">
            {{ t('forms.settings.generalForm.slug') }}
          </FieldLabel>
          <Input
            id="form-slug"
            type="text"
            :model-value="value ?? ''"
            :disabled="props.isLoading"
            :aria-invalid="!!errors.length"
            @update:model-value="(val) => handleSlugInput(val, handleChange)"
            @blur="handleBlur"
          />
          <FieldDescription v-if="value && value !== props.currentValues.slug">
            {{ t('common.labels.slugRenameHint') }}
          </FieldDescription>
          <FieldDescription v-else>
            {{ t('forms.settings.generalForm.slugDescription') }}
          </FieldDescription>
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
            {{ t('forms.settings.generalForm.description') }}
          </FieldLabel>
          <Textarea
            id="form-description"
            :model-value="value ?? ''"
            :placeholder="t('forms.settings.generalForm.descriptionPlaceholder')"
            :disabled="props.isLoading"
            :aria-invalid="!!errors.length"
            rows="3"
            @update:model-value="(val) => handleChange(val || undefined)"
            @blur="handleBlur"
          />
          <FieldDescription>
            {{ t('forms.settings.generalForm.descriptionDescription') }}
          </FieldDescription>
          <FieldError
            v-if="errors.length"
            :errors="errors"
          />
        </Field>
      </VeeField>

      <Field>
        <FieldLabel>{{ t('forms.settings.generalForm.browserTitle') }}</FieldLabel>
        <FormBrowserTitleField
          v-model="browserTitle"
          :disabled="props.isLoading"
        />
        <FieldDescription>
          {{
            t('forms.settings.generalForm.browserTitleDescription')
          }}
        </FieldDescription>
      </Field>

      <Field>
        <FieldLabel>{{ t('forms.settings.generalForm.color') }}</FieldLabel>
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
            :disabled="props.isLoading"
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
              :disabled="props.isLoading"
              @input="handleCustomColorChange"
            >
          </label>
        </div>
        <FieldDescription>{{ t('forms.settings.generalForm.colorDescription') }}</FieldDescription>
      </Field>

      <Field>
        <FieldLabel>{{ t('forms.settings.generalForm.tags') }}</FieldLabel>
        <Popover v-model:open="tagsOpen">
          <PopoverTrigger as-child>
            <Button
              variant="outline"
              role="combobox"
              :aria-expanded="tagsOpen"
              :disabled="props.isLoading"
              class="w-full justify-between sm:w-72"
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
                    <span
                      v-if="tag.description"
                      class="text-muted-foreground truncate text-xs"
                    >
                      {{ tag.description }}
                    </span>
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
              color: getContrastColor(applicableTags.find((t) => t.id === tagId)?.color ?? null),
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

      <Field v-if="isOwner">
        <FieldLabel for="form-visibility">
          {{ t('forms.settings.generalForm.visibility') }}
        </FieldLabel>
        <Select
          v-model="selectedVisibility"
          :disabled="props.isLoading"
        >
          <SelectTrigger
            id="form-visibility"
            class="w-full sm:w-60"
          >
            <SelectValue :placeholder="t('forms.settings.generalForm.visibilityPlaceholder')" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem :value="FormVisibility.PRIVATE">
              {{ t('forms.settings.generalForm.visibilityPrivate') }}
            </SelectItem>
            <SelectItem :value="FormVisibility.ORGANIZATION">
              {{ t('forms.settings.generalForm.visibilityOrganization') }}
            </SelectItem>
          </SelectContent>
        </Select>
        <FieldDescription>
          {{ t('forms.settings.generalForm.visibilityDescription') }}
        </FieldDescription>
      </Field>

      <div class="flex items-center justify-between rounded-lg border p-4">
        <div class="space-y-0.5">
          <Label
            for="form-active"
            class="text-base"
          >{{
            t('forms.settings.generalForm.isActive')
          }}</Label>
          <p class="text-muted-foreground text-sm">
            {{ t('forms.settings.generalForm.isActiveDescription') }}
          </p>
        </div>
        <Switch
          id="form-active"
          v-model:model-value="isActive"
          :disabled="props.isLoading"
        />
      </div>

      <div class="flex items-center justify-between rounded-lg border p-4">
        <div class="space-y-0.5">
          <Label
            for="form-stepper"
            class="text-base"
          >{{
            t('forms.settings.generalForm.stepper')
          }}</Label>
          <p class="text-muted-foreground text-sm">
            {{ t('forms.settings.generalForm.stepperDescription') }}
          </p>
        </div>
        <Switch
          id="form-stepper"
          v-model:model-value="stepper"
          :disabled="props.isLoading"
        />
      </div>

      <Button
        type="submit"
        class="w-fit"
        :disabled="!hasChanges || props.isLoading"
      >
        <Loader2
          v-if="props.isLoading"
          class="mr-2 h-4 w-4 animate-spin"
        />
        {{ props.isLoading ? t('common.status.saving') : t('common.actions.saveChanges') }}
      </Button>
    </FieldGroup>
  </form>
</template>
