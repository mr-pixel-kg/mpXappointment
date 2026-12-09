<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { toTypedSchema } from '@vee-validate/zod';
import { useForm, Field as VeeField } from 'vee-validate';
import { useI18n } from 'vue-i18n';
import { z } from 'zod';
import { Loader2, Pipette, Globe, MapPin, Check, ChevronsUpDown, X, Tag } from 'lucide-vue-next';
import { useTags } from '@/composables/useTags';
import { TagScope } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { getContrastColor } from '@/utils/color';
import {
  CalendarVisibility,
  type UpdateCalendarDto,
  type IANATimezone,
  type TimezoneRegion,
  TIMEZONE_REGIONS,
  getGroupedTimezones,
  formatTimezoneLabel,
  detectUserTimezone,
  isIANATimezone,
} from '@/types';

const { t } = useI18n();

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

const optionalField = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((val) => (val === '' || val === undefined ? undefined : val), schema.optional());

const slugTouched = ref(false);

const schema = computed(() =>
  z.object({
    name: optionalField(
      z
        .string()
        .min(1, t('calendars.validation.nameRequired'))
        .max(100, t('calendars.validation.nameMaxLength')),
    ),
    slug: optionalField(
      z
        .string()
        .min(1, t('calendars.validation.slugMinLength'))
        .max(100, t('calendars.validation.slugMaxLength'))
        .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, t('calendars.validation.slugFormat')),
    ),
    description: optionalField(z.string().max(500, t('calendars.validation.descriptionMaxLength'))),
    visibility: z.enum([CalendarVisibility.PRIVATE, CalendarVisibility.ORGANIZATION]).optional(),
    isActive: z.boolean().optional(),
  }),
);

const props = defineProps<{
  currentValues: {
    name: string;
    slug: string;
    description: string;
    color: string;
    visibility: CalendarVisibility;
    isActive: boolean;
    timezone: IANATimezone;
    tagIds: string[];
  };
  isOwner?: boolean;
  isLoading?: boolean;
  disabled?: boolean;
}>();

const isFormDisabled = computed(() => props.disabled || props.isLoading);

const emit = defineEmits<{
  submit: [data: UpdateCalendarDto];
}>();

const validationSchema = computed(() => toTypedSchema(schema.value));

const selectedColor = ref<string>(props.currentValues.color || PRESET_COLORS[5] || DEFAULT_COLOR);
const selectedVisibility = ref(props.currentValues.visibility);
const isActive = ref(props.currentValues.isActive);
const selectedTimezone = ref<IANATimezone>(props.currentValues.timezone);
const timezoneOpen = ref(false);
const selectedTagIds = ref<string[]>([...props.currentValues.tagIds]);
const tagsOpen = ref(false);

const { tags: availableTags, fetchTags } = useTags();

const applicableTags = computed(() =>
  availableTags.value.filter((tag) => tag.scope === null || tag.scope === TagScope.CALENDAR),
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

const groupedTimezones = computed(() => getGroupedTimezones());
const timezoneDisplayValue = computed(() => {
  if (!selectedTimezone.value) return undefined;
  return formatTimezoneLabel(selectedTimezone.value);
});

const getRegionLabel = (region: TimezoneRegion): string => {
  return t(`timezone.regions.${region}`);
};

function handleTimezoneSelect(value: string) {
  if (isIANATimezone(value)) {
    selectedTimezone.value = value;
    timezoneOpen.value = false;
  }
}

function handleDetectTimezone() {
  selectedTimezone.value = detectUserTimezone();
}

const { handleSubmit, resetForm, meta, values, setFieldValue } = useForm({
  validationSchema,
  initialValues: {
    name: props.currentValues.name,
    slug: props.currentValues.slug,
    description: props.currentValues.description,
    visibility: undefined,
    isActive: undefined,
  },
});

watch(
  () => props.currentValues,
  (newValues) => {
    selectedColor.value = newValues.color || PRESET_COLORS[5] || DEFAULT_COLOR;
    selectedVisibility.value = newValues.visibility;
    isActive.value = newValues.isActive;
    selectedTimezone.value = newValues.timezone;
    selectedTagIds.value = [...newValues.tagIds];
    resetForm({
      values: {
        name: newValues.name,
        slug: newValues.slug,
        description: newValues.description,
        visibility: undefined,
        isActive: undefined,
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
    selectedTimezone.value !== props.currentValues.timezone ||
    JSON.stringify([...selectedTagIds.value].sort()) !==
      JSON.stringify([...props.currentValues.tagIds].sort())
  );
});

const onSubmit = handleSubmit((formValues) => {
  const data: UpdateCalendarDto = {};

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
  if (selectedTimezone.value !== props.currentValues.timezone)
    data.timezone = selectedTimezone.value;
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
          <FieldLabel for="calendar-name">
            {{ t('calendars.settings.generalForm.name') }}
          </FieldLabel>
          <Input
            id="calendar-name"
            type="text"
            :model-value="value ?? ''"
            :disabled="isFormDisabled"
            :aria-invalid="!!errors.length"
            @update:model-value="(val) => handleChange(val || undefined)"
            @blur="handleBlur"
          />
          <FieldDescription>
            {{ t('calendars.settings.generalForm.nameDescription') }}
          </FieldDescription>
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
          <FieldLabel for="calendar-slug">
            {{ t('calendars.settings.generalForm.slug') }}
          </FieldLabel>
          <Input
            id="calendar-slug"
            type="text"
            :model-value="value ?? ''"
            :disabled="isFormDisabled"
            :aria-invalid="!!errors.length"
            @update:model-value="(val) => handleSlugInput(val, handleChange)"
            @blur="handleBlur"
          />
          <FieldDescription v-if="value && value !== props.currentValues.slug">
            {{ t('common.labels.slugRenameHint') }}
          </FieldDescription>
          <FieldDescription v-else>
            {{ t('calendars.settings.generalForm.slugDescription') }}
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
          <FieldLabel for="calendar-description">
            {{ t('calendars.settings.generalForm.description') }}
          </FieldLabel>
          <Textarea
            id="calendar-description"
            :model-value="value ?? ''"
            :placeholder="t('calendars.settings.generalForm.descriptionPlaceholder')"
            :disabled="isFormDisabled"
            :aria-invalid="!!errors.length"
            rows="3"
            @update:model-value="(val) => handleChange(val || undefined)"
            @blur="handleBlur"
          />
          <FieldDescription>
            {{ t('calendars.settings.generalForm.descriptionDescription') }}
          </FieldDescription>
          <FieldError
            v-if="errors.length"
            :errors="errors"
          />
        </Field>
      </VeeField>

      <Field>
        <FieldLabel>{{ t('calendars.settings.generalForm.color') }}</FieldLabel>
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
              isFormDisabled ? 'cursor-not-allowed opacity-50' : '',
            ]"
            :style="{ backgroundColor: color }"
            :disabled="isFormDisabled"
            @click="selectedColor = color"
          />
          <label
            class="relative flex h-8 w-8 items-center justify-center rounded-full border-2 transition-all"
            :class="[
              isCustomColor
                ? 'border-foreground scale-110'
                : 'border-muted-foreground/50 hover:scale-105',
              isFormDisabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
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
              :disabled="isFormDisabled"
              @input="handleCustomColorChange"
            >
          </label>
        </div>
        <FieldDescription>
          {{ t('calendars.settings.generalForm.colorDescription') }}
        </FieldDescription>
      </Field>

      <Field>
        <FieldLabel>{{ t('calendars.settings.generalForm.tags') }}</FieldLabel>
        <Popover v-model:open="tagsOpen">
          <PopoverTrigger as-child>
            <Button
              variant="outline"
              role="combobox"
              :aria-expanded="tagsOpen"
              :disabled="isFormDisabled"
              class="w-full justify-between sm:w-72"
            >
              <span class="flex items-center gap-2 truncate">
                <Tag class="h-4 w-4 shrink-0 opacity-50" />
                <span class="truncate">
                  {{ t('calendars.settings.generalForm.tagsPlaceholder') }}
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
              <CommandInput :placeholder="t('calendars.settings.generalForm.tagsSearch')" />
              <CommandList class="max-h-60">
                <CommandEmpty>{{ t('calendars.settings.generalForm.tagsEmpty') }}</CommandEmpty>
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
          {{ t('calendars.settings.generalForm.tagsDescription') }}
        </FieldDescription>
      </Field>

      <Field v-if="isOwner">
        <FieldLabel for="calendar-visibility">
          {{ t('calendars.settings.generalForm.visibility') }}
        </FieldLabel>
        <Select
          v-model="selectedVisibility"
          :disabled="isFormDisabled"
        >
          <SelectTrigger
            id="calendar-visibility"
            class="w-full sm:w-60"
          >
            <SelectValue :placeholder="t('calendars.settings.generalForm.visibilityPlaceholder')" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem :value="CalendarVisibility.PRIVATE">
              {{ t('calendars.settings.generalForm.visibilityPrivate') }}
            </SelectItem>
            <SelectItem :value="CalendarVisibility.ORGANIZATION">
              {{ t('calendars.settings.generalForm.visibilityOrganization') }}
            </SelectItem>
          </SelectContent>
        </Select>
        <FieldDescription>
          {{ t('calendars.settings.generalForm.visibilityDescription') }}
        </FieldDescription>
      </Field>

      <Field>
        <FieldLabel for="calendar-timezone">
          {{ t('calendars.settings.generalForm.timezone') }}
        </FieldLabel>
        <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Popover v-model:open="timezoneOpen">
            <PopoverTrigger as-child>
              <Button
                id="calendar-timezone"
                variant="outline"
                role="combobox"
                :aria-expanded="timezoneOpen"
                :disabled="isFormDisabled"
                class="w-full justify-between sm:w-72"
              >
                <span class="flex items-center gap-2 truncate">
                  <Globe class="h-4 w-4 shrink-0 opacity-50" />
                  <span class="truncate">
                    {{ selectedTimezone ? timezoneDisplayValue : t('timezone.selectPlaceholder') }}
                  </span>
                </span>
                <ChevronsUpDown class="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent
              class="w-full p-0 sm:w-80"
              align="start"
            >
              <Command>
                <CommandInput :placeholder="t('timezone.searchPlaceholder')" />
                <CommandList class="max-h-80">
                  <CommandEmpty>{{ t('timezone.noResults') }}</CommandEmpty>
                  <CommandGroup
                    v-for="region in TIMEZONE_REGIONS"
                    :key="region"
                    :heading="getRegionLabel(region)"
                  >
                    <CommandItem
                      v-for="tz in groupedTimezones[region]"
                      :key="tz.value"
                      :value="tz.value"
                      @select="handleTimezoneSelect(tz.value)"
                    >
                      <Check
                        class="mr-2 h-4 w-4"
                        :class="selectedTimezone === tz.value ? 'opacity-100' : 'opacity-0'"
                      />
                      {{ tz.label }}
                    </CommandItem>
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
          <Button
            type="button"
            variant="outline"
            :disabled="isFormDisabled"
            @click="handleDetectTimezone"
          >
            <MapPin class="mr-2 h-4 w-4" />
            {{ t('timezone.detectButton') }}
          </Button>
        </div>
        <FieldDescription>
          {{ t('calendars.settings.generalForm.timezoneDescription') }}
        </FieldDescription>
      </Field>

      <div class="flex items-center justify-between rounded-lg border p-4">
        <div class="space-y-0.5">
          <Label
            for="calendar-active"
            class="text-base"
          >{{
            t('calendars.settings.generalForm.isActive')
          }}</Label>
          <p class="text-muted-foreground text-sm">
            {{ t('calendars.settings.generalForm.isActiveDescription') }}
          </p>
        </div>
        <Switch
          id="calendar-active"
          v-model:model-value="isActive"
          :disabled="isFormDisabled"
        />
      </div>

      <TooltipProvider v-if="props.disabled">
        <Tooltip>
          <TooltipTrigger as-child>
            <span class="w-fit">
              <Button
                type="submit"
                class="w-fit"
                disabled
              >
                {{ t('common.actions.saveChanges') }}
              </Button>
            </span>
          </TooltipTrigger>
          <TooltipContent>
            <p>{{ t('common.permissions.noEditPermission') }}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <Button
        v-else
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
