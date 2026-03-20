<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { Plus, Trash2, Edit2, Calendar, Clock } from 'lucide-vue-next';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useCalendarAvailability } from '@/composables/useCalendarAvailability';
import type { AvailabilityOverride, CreateOverrideDto, UpdateOverrideDto } from '@/types';

const { t } = useI18n();

const props = defineProps<{
  disabled?: boolean;
}>();

const { overrides, isLoading, fetchOverrides, createOverride, updateOverride, deleteOverride } =
  useCalendarAvailability();

interface ParsedDateTime {
  date: string;
  time: string;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

function parseLocalDateTime(localDateTime: string): ParsedDateTime {
  const [datePart = '', timePart = ''] = localDateTime.split('T');
  const [yearStr = '0', monthStr = '0', dayStr = '0'] = datePart.split('-');
  const [hourStr = '0', minuteStr = '0'] = timePart.split(':');

  return {
    date: datePart,
    time: timePart.slice(0, 5),
    year: Number(yearStr),
    month: Number(monthStr),
    day: Number(dayStr),
    hour: Number(hourStr),
    minute: Number(minuteStr),
  };
}

function getTodayDateString(): string {
  return new Date().toISOString().split('T')[0] ?? '';
}

function buildDateTimeString(date: string, time: string): string {
  return `${date}T${time}:00`;
}

const showCreateDialog = ref(false);
const showEditDialog = ref(false);
const showDeleteDialog = ref(false);
const selectedOverride = ref<AvailabilityOverride | null>(null);
const isSubmitting = ref(false);

const formData = ref({
  startDate: '',
  startTime: '',
  endDate: '',
  endTime: '',
  isAvailable: false,
  title: '',
});

const sortedOverrides = computed(() => {
  return [...overrides.value].sort((a, b) => a.startAt.localeCompare(b.startAt));
});

function formatDateTime(localDateTime: string): string {
  const parsed = parseLocalDateTime(localDateTime);
  const date = new Date(parsed.year, parsed.month - 1, parsed.day, parsed.hour, parsed.minute);

  return date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function formatDateRange(startAt: string, endAt: string): string {
  const startParsed = parseLocalDateTime(startAt);
  const endParsed = parseLocalDateTime(endAt);
  const sameDay = startParsed.date === endParsed.date;

  if (sameDay) {
    const startDate = new Date(
      startParsed.year,
      startParsed.month - 1,
      startParsed.day,
      startParsed.hour,
      startParsed.minute,
    );
    const endDate = new Date(
      endParsed.year,
      endParsed.month - 1,
      endParsed.day,
      endParsed.hour,
      endParsed.minute,
    );

    const dateStr = startDate.toLocaleDateString(undefined, { dateStyle: 'medium' });
    const startTimeStr = startDate.toLocaleTimeString(undefined, { timeStyle: 'short' });
    const endTimeStr = endDate.toLocaleTimeString(undefined, { timeStyle: 'short' });

    return `${dateStr} ${startTimeStr} - ${endTimeStr}`;
  }

  return `${formatDateTime(startAt)} - ${formatDateTime(endAt)}`;
}

function resetForm() {
  formData.value = {
    startDate: '',
    startTime: '09:00',
    endDate: '',
    endTime: '17:00',
    isAvailable: false,
    title: '',
  };
}

function openCreateDialog() {
  resetForm();
  const today = getTodayDateString();
  formData.value.startDate = today;
  formData.value.endDate = today;
  showCreateDialog.value = true;
}

function openEditDialog(override: AvailabilityOverride) {
  selectedOverride.value = override;

  const startParsed = parseLocalDateTime(override.startAt);
  const endParsed = parseLocalDateTime(override.endAt);

  formData.value = {
    startDate: startParsed.date,
    startTime: startParsed.time,
    endDate: endParsed.date,
    endTime: endParsed.time,
    isAvailable: override.isAvailable,
    title: override.title ?? '',
  };

  showEditDialog.value = true;
}

function openDeleteDialog(override: AvailabilityOverride) {
  selectedOverride.value = override;
  showDeleteDialog.value = true;
}

async function handleCreate() {
  isSubmitting.value = true;
  try {
    const payload: CreateOverrideDto = {
      startAt: buildDateTimeString(formData.value.startDate, formData.value.startTime),
      endAt: buildDateTimeString(formData.value.endDate, formData.value.endTime),
      isAvailable: formData.value.isAvailable,
      title: formData.value.title || undefined,
    };

    await createOverride(payload);
    showCreateDialog.value = false;
  } finally {
    isSubmitting.value = false;
  }
}

async function handleUpdate() {
  if (!selectedOverride.value) return;

  isSubmitting.value = true;
  try {
    const payload: UpdateOverrideDto = {
      startAt: buildDateTimeString(formData.value.startDate, formData.value.startTime),
      endAt: buildDateTimeString(formData.value.endDate, formData.value.endTime),
      isAvailable: formData.value.isAvailable,
      title: formData.value.title || undefined,
    };

    await updateOverride(selectedOverride.value.id, payload);
    showEditDialog.value = false;
    selectedOverride.value = null;
  } finally {
    isSubmitting.value = false;
  }
}

async function handleDelete() {
  if (!selectedOverride.value) return;

  isSubmitting.value = true;
  try {
    await deleteOverride(selectedOverride.value.id);
    showDeleteDialog.value = false;
    selectedOverride.value = null;
  } finally {
    isSubmitting.value = false;
  }
}

onMounted(() => {
  fetchOverrides();
});
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <div>
        <h3 class="text-lg font-medium">
          {{ t('calendars.settings.availability.overrides.title') }}
        </h3>
        <p class="text-muted-foreground text-sm">
          {{ t('calendars.settings.availability.overrides.description') }}
        </p>
      </div>
      <TooltipProvider v-if="props.disabled">
        <Tooltip>
          <TooltipTrigger as-child>
            <span>
              <Button disabled>
                <Plus class="mr-2 h-4 w-4" />
                {{ t('calendars.settings.availability.overrides.addOverride') }}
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
        @click="openCreateDialog"
      >
        <Plus class="mr-2 h-4 w-4" />
        {{ t('calendars.settings.availability.overrides.addOverride') }}
      </Button>
    </div>

    <div
      v-if="isLoading"
      class="space-y-4"
    >
      <div
        v-for="i in 3"
        :key="i"
        class="rounded-lg border p-4"
      >
        <div class="flex items-center justify-between">
          <div class="space-y-2">
            <Skeleton class="h-5 w-48" />
            <Skeleton class="h-4 w-32" />
          </div>
          <div class="flex gap-2">
            <Skeleton class="h-8 w-8 rounded-md" />
            <Skeleton class="h-8 w-8 rounded-md" />
          </div>
        </div>
      </div>
    </div>

    <div
      v-else-if="overrides.length === 0"
      class="flex flex-col items-center justify-center rounded-lg border border-dashed p-8 text-center"
    >
      <Calendar class="text-muted-foreground mb-4 h-12 w-12" />
      <h4 class="font-medium">
        {{ t('calendars.settings.availability.overrides.noOverrides') }}
      </h4>
      <p class="text-muted-foreground mt-1 text-sm">
        {{ t('calendars.settings.availability.overrides.noOverridesDescription') }}
      </p>
      <TooltipProvider v-if="props.disabled">
        <Tooltip>
          <TooltipTrigger as-child>
            <span class="mt-4">
              <Button
                variant="outline"
                disabled
              >
                <Plus class="mr-2 h-4 w-4" />
                {{ t('calendars.settings.availability.overrides.addFirstOverride') }}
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
        class="mt-4"
        variant="outline"
        @click="openCreateDialog"
      >
        <Plus class="mr-2 h-4 w-4" />
        {{ t('calendars.settings.availability.overrides.addFirstOverride') }}
      </Button>
    </div>

    <div
      v-else
      class="space-y-3"
    >
      <div
        v-for="override in sortedOverrides"
        :key="override.id"
        class="flex items-center justify-between rounded-lg border p-4"
        :class="
          override.isAvailable ? 'border-l-4 border-l-green-500' : 'border-l-4 border-l-red-500'
        "
      >
        <div class="space-y-1">
          <div class="flex items-center gap-2">
            <span class="font-medium">
              {{
                override.title ||
                  (override.isAvailable
                    ? t('calendars.settings.availability.overrides.extraAvailability')
                    : t('calendars.settings.availability.overrides.blocked'))
              }}
            </span>
            <Badge :variant="override.isAvailable ? 'default' : 'destructive'">
              {{
                override.isAvailable
                  ? t('calendars.settings.availability.overrides.available')
                  : t('calendars.settings.availability.overrides.unavailable')
              }}
            </Badge>
          </div>
          <div class="text-muted-foreground flex items-center gap-1 text-sm">
            <Clock class="h-3 w-3" />
            {{ formatDateRange(override.startAt, override.endAt) }}
          </div>
        </div>

        <div class="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            :disabled="props.disabled"
            @click="openEditDialog(override)"
          >
            <Edit2 class="h-4 w-4" />
            <span class="sr-only">{{ t('common.actions.edit') }}</span>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            :disabled="props.disabled"
            @click="openDeleteDialog(override)"
          >
            <Trash2 class="h-4 w-4" />
            <span class="sr-only">{{ t('common.actions.delete') }}</span>
          </Button>
        </div>
      </div>
    </div>

    <Dialog v-model:open="showCreateDialog">
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {{
              t('calendars.settings.availability.overrides.createTitle')
            }}
          </DialogTitle>
          <DialogDescription>
            {{ t('calendars.settings.availability.overrides.createDescription') }}
          </DialogDescription>
        </DialogHeader>

        <div class="space-y-4 py-4">
          <div class="space-y-2">
            <Label for="title">{{
              t('calendars.settings.availability.overrides.labelTitle')
            }}</Label>
            <Input
              id="title"
              v-model="formData.title"
              :placeholder="t('calendars.settings.availability.overrides.titlePlaceholder')"
            />
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div class="space-y-2">
              <Label for="startDate">{{
                t('calendars.settings.availability.overrides.startDate')
              }}</Label>
              <Input
                id="startDate"
                v-model="formData.startDate"
                type="date"
              />
            </div>
            <div class="space-y-2">
              <Label for="startTime">{{
                t('calendars.settings.availability.overrides.startTime')
              }}</Label>
              <Input
                id="startTime"
                v-model="formData.startTime"
                type="time"
              />
            </div>
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div class="space-y-2">
              <Label for="endDate">{{
                t('calendars.settings.availability.overrides.endDate')
              }}</Label>
              <Input
                id="endDate"
                v-model="formData.endDate"
                type="date"
              />
            </div>
            <div class="space-y-2">
              <Label for="endTime">{{
                t('calendars.settings.availability.overrides.endTime')
              }}</Label>
              <Input
                id="endTime"
                v-model="formData.endTime"
                type="time"
              />
            </div>
          </div>

          <div class="flex items-center gap-3">
            <Switch
              id="isAvailable"
              v-model:model-value="formData.isAvailable"
            />
            <Label
              for="isAvailable"
              class="cursor-pointer"
            >
              {{
                formData.isAvailable
                  ? t('calendars.settings.availability.overrides.markAsAvailable')
                  : t('calendars.settings.availability.overrides.markAsBlocked')
              }}
            </Label>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            @click="showCreateDialog = false"
          >
            {{ t('common.actions.cancel') }}
          </Button>
          <Button
            :disabled="isSubmitting"
            @click="handleCreate"
          >
            {{ t('common.actions.create') }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog v-model:open="showEditDialog">
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{{ t('calendars.settings.availability.overrides.editTitle') }}</DialogTitle>
          <DialogDescription>
            {{ t('calendars.settings.availability.overrides.editDescription') }}
          </DialogDescription>
        </DialogHeader>

        <div class="space-y-4 py-4">
          <div class="space-y-2">
            <Label for="edit-title">{{
              t('calendars.settings.availability.overrides.labelTitle')
            }}</Label>
            <Input
              id="edit-title"
              v-model="formData.title"
              :placeholder="t('calendars.settings.availability.overrides.titlePlaceholder')"
            />
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div class="space-y-2">
              <Label for="edit-startDate">{{
                t('calendars.settings.availability.overrides.startDate')
              }}</Label>
              <Input
                id="edit-startDate"
                v-model="formData.startDate"
                type="date"
              />
            </div>
            <div class="space-y-2">
              <Label for="edit-startTime">{{
                t('calendars.settings.availability.overrides.startTime')
              }}</Label>
              <Input
                id="edit-startTime"
                v-model="formData.startTime"
                type="time"
              />
            </div>
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div class="space-y-2">
              <Label for="edit-endDate">{{
                t('calendars.settings.availability.overrides.endDate')
              }}</Label>
              <Input
                id="edit-endDate"
                v-model="formData.endDate"
                type="date"
              />
            </div>
            <div class="space-y-2">
              <Label for="edit-endTime">{{
                t('calendars.settings.availability.overrides.endTime')
              }}</Label>
              <Input
                id="edit-endTime"
                v-model="formData.endTime"
                type="time"
              />
            </div>
          </div>

          <div class="flex items-center gap-3">
            <Switch
              id="edit-isAvailable"
              v-model:model-value="formData.isAvailable"
            />
            <Label
              for="edit-isAvailable"
              class="cursor-pointer"
            >
              {{
                formData.isAvailable
                  ? t('calendars.settings.availability.overrides.markAsAvailable')
                  : t('calendars.settings.availability.overrides.markAsBlocked')
              }}
            </Label>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            @click="showEditDialog = false"
          >
            {{ t('common.actions.cancel') }}
          </Button>
          <Button
            :disabled="isSubmitting"
            @click="handleUpdate"
          >
            {{ t('common.actions.save') }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <AlertDialog v-model:open="showDeleteDialog">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {{
              t('calendars.settings.availability.overrides.deleteTitle')
            }}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {{ t('calendars.settings.availability.overrides.deleteDescription') }}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{{ t('common.actions.cancel') }}</AlertDialogCancel>
          <AlertDialogAction
            class="bg-destructive hover:bg-destructive/90 text-white"
            :disabled="isSubmitting"
            @click="handleDelete"
          >
            {{ t('common.actions.delete') }}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
