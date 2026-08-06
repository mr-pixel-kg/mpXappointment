<script setup lang="ts">
import { ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Plus } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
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
import OverrideList from './availability/OverrideList.vue';
import OverrideEditorDialog, {
  type SubmitSinglePayload,
  type SubmitMultiplePayload,
} from './availability/OverrideEditorDialog.vue';
import { useCalendarAvailabilityStore } from '@/stores/calendar-availability.store';
import { dateRangeToOverrideDto, datesToOverrideDtos } from '@/lib/availability/overrides';
import type { AvailabilityOverride, UpdateOverrideDto } from '@/types';

const { t } = useI18n();

const props = defineProps<{
  disabled?: boolean;
}>();

const store = useCalendarAvailabilityStore();

const showEditor = ref(false);
const showDeleteDialog = ref(false);
const editingOverride = ref<AvailabilityOverride | null>(null);
const overrideToDelete = ref<AvailabilityOverride | null>(null);
const isSubmitting = ref(false);
const showPast = ref(false);

const overrides = computed(() => store.overrides);

function openCreate() {
  editingOverride.value = null;
  showEditor.value = true;
}

function openEdit(override: AvailabilityOverride) {
  editingOverride.value = override;
  showEditor.value = true;
}

function openDelete(override: AvailabilityOverride) {
  overrideToDelete.value = override;
  showDeleteDialog.value = true;
}

async function handleSubmitSingle(payload: SubmitSinglePayload) {
  isSubmitting.value = true;
  try {
    const dto = dateRangeToOverrideDto(payload.startDate, payload.endDate, {
      startTime: payload.startTime,
      endTime: payload.endTime,
      isAvailable: payload.isAvailable,
      title: payload.title,
      allDay: payload.allDay,
    });
    const result = await store.createOverride(dto);
    if (result) showEditor.value = false;
  } finally {
    isSubmitting.value = false;
  }
}

async function handleSubmitMultiple(payload: SubmitMultiplePayload) {
  isSubmitting.value = true;
  try {
    const dtos = datesToOverrideDtos(payload.dates, {
      startTime: payload.startTime,
      endTime: payload.endTime,
      isAvailable: payload.isAvailable,
      title: payload.title,
      allDay: payload.allDay,
    });
    const result = await store.createOverridesBulk(dtos);
    if (result.created > 0) showEditor.value = false;
  } finally {
    isSubmitting.value = false;
  }
}

async function handleSubmitUpdate(id: string, payload: SubmitSinglePayload) {
  isSubmitting.value = true;
  try {
    const dto = dateRangeToOverrideDto(payload.startDate, payload.endDate, {
      startTime: payload.startTime,
      endTime: payload.endTime,
      isAvailable: payload.isAvailable,
      title: payload.title,
      allDay: payload.allDay,
    });
    const update: UpdateOverrideDto = {
      ...(dto.startAt !== undefined ? { startAt: dto.startAt, endAt: dto.endAt } : {}),
      ...(dto.startDate !== undefined ? { startDate: dto.startDate, endDate: dto.endDate } : {}),
      isAvailable: dto.isAvailable,
      ...(dto.title !== undefined ? { title: dto.title } : {}),
    };
    const result = await store.updateOverride(id, update);
    if (result) {
      showEditor.value = false;
      editingOverride.value = null;
    }
  } finally {
    isSubmitting.value = false;
  }
}

async function handleDelete() {
  if (!overrideToDelete.value) return;
  isSubmitting.value = true;
  try {
    const success = await store.deleteOverride(overrideToDelete.value.id);
    if (success) {
      showDeleteDialog.value = false;
      overrideToDelete.value = null;
    }
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-start justify-between gap-3">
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
        @click="openCreate"
      >
        <Plus class="mr-2 h-4 w-4" />
        {{ t('calendars.settings.availability.overrides.addOverride') }}
      </Button>
    </div>

    <div class="flex items-center gap-2">
      <Switch
        id="show-past-overrides"
        v-model:model-value="showPast"
      />
      <Label
        for="show-past-overrides"
        class="text-muted-foreground cursor-pointer text-sm"
      >
        {{ t('calendars.settings.availability.overrides.showPast') }}
      </Label>
    </div>

    <div
      v-if="store.isLoadingOverrides"
      class="space-y-3"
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

    <OverrideList
      v-else
      :overrides="overrides"
      :show-past="showPast"
      :disabled="props.disabled"
      @edit="openEdit"
      @remove="openDelete"
    />

    <OverrideEditorDialog
      v-model:open="showEditor"
      :override="editingOverride"
      :is-submitting="isSubmitting"
      @submit-single="handleSubmitSingle"
      @submit-multiple="handleSubmitMultiple"
      @submit-update="handleSubmitUpdate"
    />

    <AlertDialog v-model:open="showDeleteDialog">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {{ t('calendars.settings.availability.overrides.deleteTitle') }}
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
