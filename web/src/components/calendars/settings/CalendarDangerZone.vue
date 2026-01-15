<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { AlertTriangle, Loader2, LogOut, Trash2 } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

const { t } = useI18n();

const props = defineProps<{
  calendarName: string;
  isOwner?: boolean;
  isLoading?: boolean;
}>();

const emit = defineEmits<{
  delete: [];
  leave: [];
}>();

const deleteDialogOpen = ref(false);
const leaveDialogOpen = ref(false);
const confirmationInput = ref('');
const error = ref('');
const hasAttemptedSubmit = ref(false);

function handleDelete(e: Event) {
  e.preventDefault();
  hasAttemptedSubmit.value = true;

  if (confirmationInput.value !== props.calendarName) {
    error.value = t('calendars.settings.dangerZone.nameMismatch');
    return;
  }

  error.value = '';
  emit('delete');
}

function handleLeave() {
  emit('leave');
}

function resetForm() {
  confirmationInput.value = '';
  error.value = '';
  hasAttemptedSubmit.value = false;
}

watch(deleteDialogOpen, () => {
  resetForm();
});

const canSubmit = computed(() => confirmationInput.value === props.calendarName);
</script>

<template>
  <div class="space-y-4">
    <div
      class="border-destructive/50 bg-destructive/5 flex items-start gap-4 rounded-lg border p-4"
    >
      <AlertTriangle class="text-destructive mt-0.5 h-5 w-5 shrink-0" />
      <div class="space-y-1">
        <h4 class="text-destructive font-medium">
          {{ t('calendars.settings.dangerZone.warning') }}
        </h4>
        <p class="text-muted-foreground text-sm">
          {{
            isOwner
              ? t('calendars.settings.dangerZone.deleteDescription')
              : t('calendars.settings.dangerZone.leaveDescription')
          }}
        </p>
      </div>
    </div>

    <AlertDialog v-if="isOwner" v-model:open="deleteDialogOpen">
      <AlertDialogTrigger as-child>
        <Button variant="destructive">
          <Trash2 class="mr-2 h-4 w-4" />
          {{ t('calendars.settings.dangerZone.deleteCalendar') }}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <form @submit="handleDelete">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {{ t('calendars.settings.dangerZone.confirmDeleteTitle') }}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {{
                t('calendars.settings.dangerZone.confirmDeleteDescription', {
                  name: props.calendarName,
                })
              }}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div class="space-y-2 py-4">
            <Label for="delete-confirm">{{
              t('calendars.settings.dangerZone.confirmLabel', {
                name: props.calendarName,
              })
            }}</Label>
            <Input
              id="delete-confirm"
              v-model="confirmationInput"
              type="text"
              :placeholder="props.calendarName"
              :disabled="props.isLoading"
              :class="{ 'border-destructive': hasAttemptedSubmit && error }"
            />
            <p v-if="hasAttemptedSubmit && error" class="text-destructive text-sm">
              {{ error }}
            </p>
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel :disabled="props.isLoading">
              {{ t('common.actions.cancel') }}
            </AlertDialogCancel>
            <Button type="submit" variant="destructive" :disabled="!canSubmit || props.isLoading">
              <Loader2 v-if="props.isLoading" class="mr-2 h-4 w-4 animate-spin" />
              {{
                props.isLoading
                  ? t('common.status.deleting')
                  : t('calendars.settings.dangerZone.deleteButton')
              }}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>

    <AlertDialog v-else v-model:open="leaveDialogOpen">
      <AlertDialogTrigger as-child>
        <Button variant="destructive">
          <LogOut class="mr-2 h-4 w-4" />
          {{ t('calendars.settings.dangerZone.leaveCalendar') }}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {{ t('calendars.settings.dangerZone.confirmLeaveTitle') }}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {{ t('calendars.settings.dangerZone.confirmLeaveDescription') }}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel :disabled="props.isLoading">
            {{ t('common.actions.cancel') }}
          </AlertDialogCancel>
          <Button variant="destructive" :disabled="props.isLoading" @click="handleLeave">
            <Loader2 v-if="props.isLoading" class="mr-2 h-4 w-4 animate-spin" />
            {{
              props.isLoading
                ? t('common.status.leaving')
                : t('calendars.settings.dangerZone.leaveButton')
            }}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
