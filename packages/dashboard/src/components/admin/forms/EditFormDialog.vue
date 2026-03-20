<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import type { FormResponseDto, UpdateFormDto, TagResponseDto } from '@/types';
import { FormVisibility, TagScope } from '@/types';
import { Pipette, Check, ChevronsUpDown, X, Tag } from 'lucide-vue-next';
import { formsApi } from '@/api/forms.api';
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
  form: FormResponseDto | null;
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
});

const selectedTagIds = ref<string[]>([]);
const tagsOpen = ref(false);
const availableTags = ref<TagResponseDto[]>([]);

const applicableTags = computed(() =>
  availableTags.value.filter((tag) => tag.scope === null || tag.scope === TagScope.FORM),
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

watch(
  () => props.form,
  (form) => {
    if (form) {
      formData.value = {
        name: form.name,
        slug: form.slug,
        description: form.description || '',
        color: form.color || '',
        visibility: form.visibility,
        isActive: form.isActive,
      };
      selectedTagIds.value = form.tags?.map((t) => t.id) ?? [];
    }
  },
  { immediate: true },
);

async function handleSubmit() {
  if (!props.form) return;

  isUpdating.value = true;
  try {
    const updateDto: UpdateFormDto = {};

    if (formData.value.name !== props.form.name) {
      updateDto.name = formData.value.name;
    }
    if (formData.value.slug !== props.form.slug) {
      updateDto.slug = formData.value.slug;
    }
    if (formData.value.description !== (props.form.description || '')) {
      updateDto.description = formData.value.description || undefined;
    }
    if (formData.value.color !== (props.form.color || '')) {
      updateDto.color = formData.value.color || undefined;
    }
    if (formData.value.visibility !== props.form.visibility) {
      updateDto.visibility = formData.value
        .visibility as (typeof FormVisibility)[keyof typeof FormVisibility];
    }
    if (formData.value.isActive !== props.form.isActive) {
      updateDto.isActive = formData.value.isActive;
    }

    const originalTagIds = [...(props.form.tags?.map((t) => t.id) ?? [])].sort();
    const newTagIds = [...selectedTagIds.value].sort();
    if (JSON.stringify(originalTagIds) !== JSON.stringify(newTagIds)) {
      updateDto.tagIds = selectedTagIds.value;
    }

    if (Object.keys(updateDto).length === 0) {
      emit('update:open', false);
      return;
    }

    await formsApi.update(props.organizationId, props.form.id, updateDto);
    toast.success(t('admin.forms.edit.success'));
    emit('updated');
    emit('update:open', false);
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('admin.forms.edit.error')));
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
        <DialogTitle>{{ t('admin.forms.edit.title') }}</DialogTitle>
        <DialogDescription>
          {{ t('admin.forms.edit.description') }}
        </DialogDescription>
      </DialogHeader>

      <form @submit.prevent="handleSubmit">
        <div class="grid gap-4 py-4">
          <div class="grid gap-2">
            <Label for="name">{{ t('admin.forms.edit.name') }}</Label>
            <Input
              id="name"
              v-model="formData.name"
              :disabled="isUpdating"
              :placeholder="t('admin.forms.edit.namePlaceholder')"
            />
          </div>

          <div class="grid gap-2">
            <Label for="slug">{{ t('admin.forms.edit.slug') }}</Label>
            <Input
              id="slug"
              v-model="formData.slug"
              :disabled="isUpdating"
              :placeholder="t('admin.forms.edit.slugPlaceholder')"
            />
            <p class="text-muted-foreground text-sm">
              {{ t('admin.forms.edit.slugDescription') }}
            </p>
          </div>

          <div class="grid gap-2">
            <Label for="description">{{ t('admin.forms.edit.descriptionLabel') }}</Label>
            <Textarea
              id="description"
              v-model="formData.description"
              :disabled="isUpdating"
              :placeholder="t('admin.forms.edit.descriptionPlaceholder')"
              rows="3"
            />
          </div>

          <div class="grid gap-2">
            <Label>{{ t('admin.forms.edit.color') }}</Label>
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
              {{ t('admin.forms.edit.colorDescription') }}
            </p>
          </div>

          <div class="grid gap-2">
            <Label>{{ t('forms.settings.generalForm.tags') }}</Label>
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
              {{ t('forms.settings.generalForm.tagsDescription') }}
            </p>
          </div>

          <div class="grid gap-2">
            <Label for="visibility">{{ t('admin.forms.edit.visibility') }}</Label>
            <Select
              v-model="formData.visibility"
              :disabled="isUpdating"
            >
              <SelectTrigger>
                <SelectValue :placeholder="t('admin.forms.edit.visibilityPlaceholder')" />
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
          </div>

          <div class="flex items-center justify-between">
            <div>
              <Label for="isActive">{{ t('admin.forms.edit.isActive') }}</Label>
              <p class="text-muted-foreground text-sm">
                {{ t('admin.forms.edit.isActiveDescription') }}
              </p>
            </div>
            <Switch
              id="isActive"
              :checked="formData.isActive"
              :disabled="isUpdating"
              @update:checked="formData.isActive = $event"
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
