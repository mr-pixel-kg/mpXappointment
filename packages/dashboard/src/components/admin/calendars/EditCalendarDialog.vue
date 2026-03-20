<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { Pipette, Globe, Check, ChevronsUpDown, MapPin, X, Tag } from 'lucide-vue-next';
import type { CalendarResponseDto, UpdateCalendarDto, TagResponseDto } from '@/types';
import {
  CalendarVisibility,
  TagScope,
  type IANATimezone,
  type TimezoneRegion,
  TIMEZONE_REGIONS,
  getGroupedTimezones,
  formatTimezoneLabel,
  detectUserTimezone,
  isIANATimezone,
} from '@/types';
import { calendarsApi } from '@/api/calendars.api';
import { tagsApi } from '@/api/tags.api';
import { getApiErrorMessage } from '@/utils/error';
import { getContrastColor } from '@/utils/color';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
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

const props = defineProps<{
  open: boolean;
  calendar: CalendarResponseDto | null;
  organizationId: string;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  updated: [];
}>();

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

const isUpdating = ref(false);
const formData = ref({
  name: '',
  slug: '',
  description: '',
  color: '',
  visibility: '' as string,
  isActive: true,
  timezone: '' as string,
});

const timezoneOpen = ref(false);
const selectedTagIds = ref<string[]>([]);
const tagsOpen = ref(false);
const availableTags = ref<TagResponseDto[]>([]);

const applicableTags = computed(() =>
  availableTags.value.filter((tag) => tag.scope === null || tag.scope === TagScope.CALENDAR),
);

function removeTag(tagId: string) {
  selectedTagIds.value = selectedTagIds.value.filter((id) => id !== tagId);
}

async function fetchTags() {
  try {
    availableTags.value = await tagsApi.findAll(props.organizationId);
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('tags.messages.loadError')));
  }
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) fetchTags();
  },
  { immediate: true },
);

const isCustomColor = computed(
  () => formData.value.color !== '' && !PRESET_COLORS.includes(formData.value.color),
);

function handleCustomColorChange(event: Event) {
  const input = event.target as HTMLInputElement;
  formData.value.color = input.value;
}

const groupedTimezones = computed(() => getGroupedTimezones());
const timezoneDisplayValue = computed(() => {
  if (!formData.value.timezone) return undefined;
  return formatTimezoneLabel(formData.value.timezone as IANATimezone);
});

const getRegionLabel = (region: TimezoneRegion): string => {
  return t(`timezone.regions.${region}`);
};

function handleTimezoneSelect(value: string) {
  if (isIANATimezone(value)) {
    formData.value.timezone = value;
    timezoneOpen.value = false;
  }
}

function handleDetectTimezone() {
  formData.value.timezone = detectUserTimezone();
}

watch(
  () => props.calendar,
  (calendar) => {
    if (calendar) {
      formData.value = {
        name: calendar.name,
        slug: calendar.slug,
        description: calendar.description || '',
        color: calendar.color || '',
        visibility: calendar.visibility,
        isActive: calendar.isActive,
        timezone: calendar.timezone || '',
      };
      selectedTagIds.value = calendar.tags?.map((t) => t.id) ?? [];
    }
  },
  { immediate: true },
);

async function handleSubmit() {
  if (!props.calendar) return;

  isUpdating.value = true;
  try {
    const updateDto: UpdateCalendarDto = {};

    if (formData.value.name !== props.calendar.name) {
      updateDto.name = formData.value.name;
    }
    if (formData.value.slug !== props.calendar.slug) {
      updateDto.slug = formData.value.slug;
    }
    if (formData.value.description !== (props.calendar.description || '')) {
      updateDto.description = formData.value.description || undefined;
    }
    if (formData.value.color !== (props.calendar.color || '')) {
      updateDto.color = formData.value.color || undefined;
    }
    if (formData.value.visibility !== props.calendar.visibility) {
      updateDto.visibility = formData.value
        .visibility as (typeof CalendarVisibility)[keyof typeof CalendarVisibility];
    }
    if (formData.value.isActive !== props.calendar.isActive) {
      updateDto.isActive = formData.value.isActive;
    }
    if (formData.value.timezone !== (props.calendar.timezone || '')) {
      updateDto.timezone = formData.value.timezone as IANATimezone;
    }

    const originalTagIds = [...(props.calendar.tags?.map((t) => t.id) ?? [])].sort();
    const newTagIds = [...selectedTagIds.value].sort();
    if (JSON.stringify(originalTagIds) !== JSON.stringify(newTagIds)) {
      updateDto.tagIds = selectedTagIds.value;
    }

    if (Object.keys(updateDto).length === 0) {
      emit('update:open', false);
      return;
    }

    await calendarsApi.update(props.organizationId, props.calendar.id, updateDto);
    toast.success(t('admin.calendars.edit.success'));
    emit('updated');
    emit('update:open', false);
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('admin.calendars.edit.error')));
  } finally {
    isUpdating.value = false;
  }
}

function handleCancel() {
  emit('update:open', false);
}
</script>

<template>
  <Dialog
    :open="props.open"
    @update:open="emit('update:open', $event)"
  >
    <DialogContent class="sm:max-w-[500px]">
      <DialogHeader>
        <DialogTitle>{{ t('admin.calendars.edit.title') }}</DialogTitle>
        <DialogDescription>
          {{ t('admin.calendars.edit.description') }}
        </DialogDescription>
      </DialogHeader>

      <form @submit.prevent="handleSubmit">
        <div class="grid gap-4 py-4">
          <div class="grid gap-2">
            <Label for="name">{{ t('admin.calendars.edit.name') }}</Label>
            <Input
              id="name"
              v-model="formData.name"
              :disabled="isUpdating"
              :placeholder="t('admin.calendars.edit.namePlaceholder')"
            />
          </div>

          <div class="grid gap-2">
            <Label for="slug">{{ t('admin.calendars.edit.slug') }}</Label>
            <Input
              id="slug"
              v-model="formData.slug"
              :disabled="isUpdating"
              :placeholder="t('admin.calendars.edit.slugPlaceholder')"
            />
            <p class="text-muted-foreground text-sm">
              {{ t('admin.calendars.edit.slugDescription') }}
            </p>
          </div>

          <div class="grid gap-2">
            <Label for="description">{{ t('admin.calendars.edit.descriptionLabel') }}</Label>
            <Textarea
              id="description"
              v-model="formData.description"
              :disabled="isUpdating"
              :placeholder="t('admin.calendars.edit.descriptionPlaceholder')"
              rows="3"
            />
          </div>

          <div class="grid gap-2">
            <Label>{{ t('calendars.settings.generalForm.color') }}</Label>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="color in PRESET_COLORS"
                :key="color"
                type="button"
                class="h-8 w-8 rounded-full border-2 transition-all"
                :class="[
                  formData.color === color
                    ? 'border-foreground scale-110'
                    : 'border-transparent hover:scale-105',
                ]"
                :style="{ backgroundColor: color }"
                :disabled="isUpdating"
                @click="formData.color = color"
              />
              <label
                class="relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-2 transition-all"
                :class="[
                  isCustomColor
                    ? 'border-foreground scale-110'
                    : 'border-muted-foreground/50 hover:scale-105',
                ]"
                :style="isCustomColor ? { backgroundColor: formData.color } : {}"
              >
                <Pipette
                  v-if="!isCustomColor"
                  class="text-muted-foreground h-4 w-4"
                />
                <input
                  type="color"
                  class="absolute h-0 w-0 opacity-0"
                  :value="formData.color || DEFAULT_COLOR"
                  :disabled="isUpdating"
                  @input="handleCustomColorChange"
                >
              </label>
            </div>
            <p class="text-muted-foreground text-sm">
              {{ t('calendars.settings.generalForm.colorDescription') }}
            </p>
          </div>

          <div class="grid gap-2">
            <Label>{{ t('calendars.settings.generalForm.tags') }}</Label>
            <Popover v-model:open="tagsOpen">
              <PopoverTrigger as-child>
                <Button
                  variant="outline"
                  role="combobox"
                  :aria-expanded="tagsOpen"
                  :disabled="isUpdating"
                  class="w-full justify-between"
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
              class="mt-1 flex flex-wrap gap-1.5"
            >
              <Badge
                v-for="tagId in selectedTagIds"
                :key="tagId"
                :style="{
                  backgroundColor: availableTags.find((t) => t.id === tagId)?.color || '#6b7280',
                  color: getContrastColor(availableTags.find((t) => t.id === tagId)?.color ?? null),
                  borderColor: availableTags.find((t) => t.id === tagId)?.color || '#6b7280',
                }"
                class="cursor-pointer gap-1"
                @click="removeTag(tagId)"
              >
                {{ availableTags.find((t) => t.id === tagId)?.name ?? tagId }}
                <X class="h-3 w-3" />
              </Badge>
            </div>
            <p class="text-muted-foreground text-sm">
              {{ t('calendars.settings.generalForm.tagsDescription') }}
            </p>
          </div>

          <div class="grid gap-2">
            <Label for="visibility">{{ t('admin.calendars.edit.visibility') }}</Label>
            <Select
              v-model="formData.visibility"
              :disabled="isUpdating"
            >
              <SelectTrigger>
                <SelectValue :placeholder="t('admin.calendars.edit.visibilityPlaceholder')" />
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
          </div>

          <div class="grid gap-2">
            <Label>{{ t('calendars.settings.generalForm.timezone') }}</Label>
            <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div class="w-full min-w-0 sm:flex-1">
                <Popover v-model:open="timezoneOpen">
                  <PopoverTrigger as-child>
                    <Button
                      variant="outline"
                      role="combobox"
                      :aria-expanded="timezoneOpen"
                      :disabled="isUpdating"
                      class="w-full justify-between"
                    >
                      <span class="flex items-center gap-2 truncate">
                        <Globe class="h-4 w-4 shrink-0 opacity-50" />
                        <span class="truncate">
                          {{
                            formData.timezone
                              ? timezoneDisplayValue
                              : t('timezone.selectPlaceholder')
                          }}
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
                              :class="formData.timezone === tz.value ? 'opacity-100' : 'opacity-0'"
                            />
                            {{ tz.label }}
                          </CommandItem>
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
              <Button
                type="button"
                variant="outline"
                :disabled="isUpdating"
                class="shrink-0 whitespace-nowrap"
                @click="handleDetectTimezone"
              >
                <MapPin class="mr-2 h-4 w-4" />
                {{ t('timezone.detectButton') }}
              </Button>
            </div>
            <p class="text-muted-foreground text-sm">
              {{ t('calendars.settings.generalForm.timezoneDescription') }}
            </p>
          </div>

          <div class="flex items-center justify-between rounded-lg border p-4">
            <div class="space-y-0.5">
              <Label for="isActive">{{ t('admin.calendars.edit.isActive') }}</Label>
              <p class="text-muted-foreground text-sm">
                {{ t('admin.calendars.edit.isActiveDescription') }}
              </p>
            </div>
            <Switch
              id="isActive"
              v-model:model-value="formData.isActive"
              :disabled="isUpdating"
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            :disabled="isUpdating"
            @click="handleCancel"
          >
            {{ t('common.actions.cancel') }}
          </Button>
          <Button
            type="submit"
            :disabled="isUpdating"
          >
            {{ isUpdating ? t('common.status.saving') : t('common.actions.saveChanges') }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
