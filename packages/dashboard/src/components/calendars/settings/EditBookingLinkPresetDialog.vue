<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { Loader2, Lock, Unlock } from 'lucide-vue-next';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import type { BookingLinkPresetResponseDto, UpdateBookingLinkPresetDto } from '@/types';

const { t } = useI18n();

const props = defineProps<{
  open: boolean;
  preset: BookingLinkPresetResponseDto | null;
  isLoading: boolean;
  fieldLabels?: Record<string, string>;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  submit: [presetId: string, dto: UpdateBookingLinkPresetDto];
}>();

const label = ref('');
const description = ref('');
const expiresAt = ref('');
const maxUses = ref<number | undefined>(undefined);

watch(
  () => props.open,
  (open) => {
    if (open && props.preset) {
      label.value = props.preset.label;
      description.value = props.preset.description ?? '';
      expiresAt.value = props.preset.expiresAt
        ? new Date(props.preset.expiresAt).toISOString().split('T')[0]
        : '';
      maxUses.value = props.preset.maxUses ?? undefined;
    }
  },
);

const hasChanges = computed(() => {
  if (!props.preset) return false;
  if (label.value !== props.preset.label) return true;
  if ((description.value || null) !== (props.preset.description ?? null)) return true;
  const currentExpiry = expiresAt.value
    ? new Date(expiresAt.value).toISOString().split('T')[0]
    : '';
  const presetExpiry = props.preset.expiresAt
    ? new Date(props.preset.expiresAt).toISOString().split('T')[0]
    : '';
  if (currentExpiry !== presetExpiry) return true;
  if ((maxUses.value ?? null) !== (props.preset.maxUses ?? null)) return true;
  return false;
});

const canSubmit = computed(() => {
  return label.value.trim().length > 0 && hasChanges.value && !props.isLoading;
});

function handleSubmit() {
  if (!props.preset) return;

  const dto: UpdateBookingLinkPresetDto = {};

  if (label.value !== props.preset.label) {
    dto.label = label.value.trim();
  }

  const newDescription = description.value.trim() || null;
  if (newDescription !== (props.preset.description ?? null)) {
    dto.description = newDescription;
  }

  const newExpiresAt = expiresAt.value ? new Date(expiresAt.value).toISOString() : null;
  const presetExpiresAt = props.preset.expiresAt
    ? new Date(props.preset.expiresAt).toISOString()
    : null;
  if (newExpiresAt !== presetExpiresAt) {
    dto.expiresAt = newExpiresAt;
  }

  const newMaxUses = maxUses.value && maxUses.value > 0 ? maxUses.value : null;
  if (newMaxUses !== (props.preset.maxUses ?? null)) {
    dto.maxUses = newMaxUses;
  }

  emit('submit', props.preset.id, dto);
}
</script>

<template>
  <Dialog
    :open="open"
    @update:open="(v) => emit('update:open', v)"
  >
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{{ t('calendars.settings.editPresetDialog.title') }}</DialogTitle>
        <DialogDescription>
          {{ t('calendars.settings.editPresetDialog.description') }}
        </DialogDescription>
      </DialogHeader>

      <div
        v-if="preset"
        class="space-y-4 py-4"
      >
        <div class="space-y-2">
          <Label for="edit-preset-label">
            {{ t('calendars.settings.createPresetDialog.labelField') }}
          </Label>
          <Input
            id="edit-preset-label"
            v-model="label"
            :disabled="isLoading"
            maxlength="200"
          />
        </div>

        <div class="space-y-2">
          <Label for="edit-preset-description">
            {{ t('calendars.settings.createPresetDialog.descriptionField') }}
          </Label>
          <Textarea
            id="edit-preset-description"
            v-model="description"
            :placeholder="t('calendars.settings.createPresetDialog.descriptionPlaceholder')"
            :disabled="isLoading"
            rows="2"
            maxlength="500"
          />
        </div>

        <Separator />

        <div class="grid grid-cols-2 gap-4">
          <div class="space-y-2">
            <Label for="edit-preset-expires">
              {{ t('calendars.settings.createPresetDialog.expiresAt') }}
            </Label>
            <Input
              id="edit-preset-expires"
              v-model="expiresAt"
              type="date"
              :disabled="isLoading"
            />
          </div>

          <div class="space-y-2">
            <Label for="edit-preset-max-uses">
              {{ t('calendars.settings.createPresetDialog.maxUses') }}
            </Label>
            <Input
              id="edit-preset-max-uses"
              v-model.number="maxUses"
              type="number"
              min="1"
              :placeholder="t('calendars.settings.createPresetDialog.maxUsesPlaceholder')"
              :disabled="isLoading"
            />
          </div>
        </div>

        <Separator />

        <div class="space-y-2">
          <Label>
            {{ t('calendars.settings.editPresetDialog.payloadSummary') }}
            <span class="text-muted-foreground ml-1 text-xs font-normal">
              ({{ preset.payload.length }})
            </span>
          </Label>
          <div
            v-if="preset.payload.length > 0"
            class="space-y-2"
          >
            <div
              v-for="override in preset.payload"
              :key="override.fieldId"
              class="bg-muted/50 flex items-center gap-3 rounded-md px-3 py-2"
            >
              <Lock
                v-if="override.isLocked"
                class="h-3.5 w-3.5 shrink-0 text-amber-500"
              />
              <Unlock
                v-else
                class="text-muted-foreground h-3.5 w-3.5 shrink-0"
              />
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-2">
                  <span class="text-sm font-medium">
                    {{ fieldLabels?.[override.fieldId] ?? override.fieldId }}
                  </span>
                  <Badge
                    v-if="override.isLocked"
                    variant="secondary"
                    class="border-amber-500/50 bg-amber-500/10 text-xs text-amber-600"
                  >
                    {{ t('calendars.settings.editPresetDialog.locked') }}
                  </Badge>
                </div>
                <p
                  v-if="'value' in override"
                  class="text-muted-foreground truncate text-xs"
                >
                  {{ override.value ?? '—' }}
                </p>
                <p
                  v-else
                  class="text-muted-foreground text-xs italic"
                >
                  {{ t('calendars.settings.editPresetDialog.noValue') }}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="flex justify-end gap-3">
        <Button
          variant="outline"
          :disabled="isLoading"
          @click="emit('update:open', false)"
        >
          {{ t('common.actions.cancel') }}
        </Button>
        <Button
          :disabled="!canSubmit"
          @click="handleSubmit"
        >
          <Loader2
            v-if="isLoading"
            class="mr-2 h-4 w-4 animate-spin"
          />
          {{ t('calendars.settings.editPresetDialog.submit') }}
        </Button>
      </div>
    </DialogContent>
  </Dialog>
</template>
