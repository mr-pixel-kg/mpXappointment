<script setup lang="ts">
import { ref, watch, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Loader2, RefreshCcw } from 'lucide-vue-next';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Field, FieldGroup, FieldLabel, FieldDescription } from '@/components/ui/field';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import type { TagResponseDto, UpdateTagItemDto, TagScope } from '@/types';

const { t } = useI18n();

const props = defineProps<{
  open: boolean;
  tag?: TagResponseDto | null;
  isLoading?: boolean;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  save: [data: UpdateTagItemDto];
}>();

const isEditing = computed(() => !!props.tag);

const TAG_COLORS = [
  '#ef4444',
  '#f97316',
  '#f59e0b',
  '#eab308',
  '#84cc16',
  '#22c55e',
  '#10b981',
  '#14b8a6',
  '#06b6d4',
  '#0ea5e9',
  '#3b82f6',
  '#6366f1',
  '#8b5cf6',
  '#a855f7',
  '#d946ef',
  '#ec4899',
  '#f43f5e',
  '#64748b',
];

function randomColor(): string {
  return TAG_COLORS[Math.floor(Math.random() * TAG_COLORS.length)];
}

const name = ref('');
const description = ref('');
const color = ref('');
const scope = ref<string>('all');
const isGroup = ref(false);

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen && props.tag) {
      name.value = props.tag.name;
      description.value = props.tag.description ?? '';
      color.value = props.tag.color ?? randomColor();
      scope.value = props.tag.scope ?? 'all';
      isGroup.value = props.tag.isGroup;
    } else if (isOpen) {
      name.value = '';
      description.value = '';
      color.value = randomColor();
      scope.value = 'all';
      isGroup.value = false;
    }
  },
);

const canSubmit = computed(() => name.value.trim().length > 0);

function onSubmit() {
  if (!canSubmit.value) return;

  const data: UpdateTagItemDto = {
    name: name.value.trim(),
    description: description.value.trim() || null,
    color: color.value || null,
    scope: scope.value === 'all' ? null : (scope.value as TagScope),
    isGroup: isGroup.value,
  };

  if (props.tag) {
    data.id = props.tag.id;
  }

  emit('save', data);
}

function close() {
  emit('update:open', false);
}
</script>

<template>
  <Dialog
    :open="open"
    @update:open="close"
  >
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>
          {{
            isEditing
              ? t('organizations.settings.tagDialog.editTitle')
              : t('organizations.settings.tagDialog.addTitle')
          }}
        </DialogTitle>
        <DialogDescription>
          {{
            isEditing
              ? t('organizations.settings.tagDialog.editDescription')
              : t('organizations.settings.tagDialog.addDescription')
          }}
        </DialogDescription>
      </DialogHeader>

      <form @submit.prevent="onSubmit">
        <FieldGroup class="gap-4 py-4">
          <Field>
            <FieldLabel>{{ t('organizations.settings.tagsManager.name') }}</FieldLabel>
            <Input
              v-model="name"
              :placeholder="t('organizations.settings.tagDialog.namePlaceholder')"
              :disabled="props.isLoading"
              maxlength="100"
            />
          </Field>

          <Field>
            <FieldLabel>{{ t('organizations.settings.tagsManager.description') }}</FieldLabel>
            <Textarea
              v-model="description"
              :placeholder="t('organizations.settings.tagDialog.descriptionPlaceholder')"
              :disabled="props.isLoading"
              maxlength="500"
              rows="2"
            />
          </Field>

          <Field>
            <FieldLabel>{{ t('organizations.settings.tagsManager.color') }}</FieldLabel>
            <div class="flex items-center gap-2">
              <label
                class="relative flex h-8 w-8 shrink-0 cursor-pointer rounded-md border"
                :style="{ backgroundColor: color || 'transparent' }"
              >
                <input
                  type="color"
                  class="absolute h-0 w-0 opacity-0"
                  :value="color || '#3b82f6'"
                  :disabled="props.isLoading"
                  @input="(e) => (color = (e.target as HTMLInputElement).value)"
                >
              </label>
              <Input
                v-model="color"
                :placeholder="t('organizations.settings.tagDialog.colorPlaceholder')"
                :disabled="props.isLoading"
                maxlength="7"
                class="flex-1"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                class="h-8 w-8 shrink-0"
                :disabled="props.isLoading"
                @click="color = randomColor()"
              >
                <RefreshCcw class="h-4 w-4" />
              </Button>
            </div>
          </Field>

          <Field>
            <FieldLabel>{{ t('organizations.settings.tagsManager.scope') }}</FieldLabel>
            <Select
              :model-value="scope"
              :disabled="props.isLoading"
              @update:model-value="(val) => (scope = val as string)"
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  {{ t('organizations.settings.tagsManager.scopeAll') }}
                </SelectItem>
                <SelectItem value="calendar">
                  {{ t('organizations.settings.tagsManager.scopeCalendar') }}
                </SelectItem>
                <SelectItem value="form">
                  {{ t('organizations.settings.tagsManager.scopeForm') }}
                </SelectItem>
              </SelectContent>
            </Select>
            <FieldDescription>
              {{ t('organizations.settings.tagDialog.scopeDescription') }}
            </FieldDescription>
          </Field>

          <Field>
            <div class="flex items-center justify-between">
              <div class="space-y-0.5">
                <FieldLabel>{{ t('organizations.settings.tagsManager.isGroup') }}</FieldLabel>
                <FieldDescription>
                  {{ t('organizations.settings.tagsManager.isGroupDescription') }}
                </FieldDescription>
              </div>
              <Switch
                v-model:model-value="isGroup"
                :disabled="props.isLoading"
              />
            </div>
          </Field>
        </FieldGroup>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            :disabled="props.isLoading"
            @click="close"
          >
            {{ t('common.actions.cancel') }}
          </Button>
          <Button
            type="submit"
            :disabled="!canSubmit || props.isLoading"
          >
            <Loader2
              v-if="props.isLoading"
              class="animate-spin"
            />
            {{
              isEditing
                ? t('organizations.settings.tagDialog.save')
                : t('organizations.settings.tagDialog.create')
            }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
