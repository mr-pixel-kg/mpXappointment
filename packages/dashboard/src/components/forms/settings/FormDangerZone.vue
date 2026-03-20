<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { AlertTriangle, Trash2, LogOut, Loader2 } from 'lucide-vue-next';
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
} from '@/components/ui/alert-dialog';

const { t } = useI18n();

const props = defineProps<{
  formName: string;
  isOwner?: boolean;
  isLoading?: boolean;
}>();

const emit = defineEmits<{
  delete: [];
  leave: [];
}>();

const deleteDialogOpen = ref(false);
const leaveDialogOpen = ref(false);
const confirmName = ref('');
const error = ref('');
const hasAttemptedSubmit = ref(false);

const canSubmitDelete = computed(() => confirmName.value === props.formName);

watch(deleteDialogOpen, (isOpen) => {
  if (!isOpen) {
    confirmName.value = '';
    error.value = '';
    hasAttemptedSubmit.value = false;
  }
});

function handleDeleteSubmit(e: Event) {
  e.preventDefault();
  hasAttemptedSubmit.value = true;

  if (confirmName.value !== props.formName) {
    error.value = t('forms.settings.dangerZone.nameMismatch');
    return;
  }

  error.value = '';
  emit('delete');
}

function handleLeaveConfirm() {
  emit('leave');
}
</script>

<template>
  <div class="space-y-4">
    <template v-if="isOwner">
      <div
        class="border-destructive/50 bg-destructive/5 flex items-start gap-4 rounded-lg border p-4"
      >
        <AlertTriangle class="text-destructive mt-0.5 h-5 w-5 shrink-0" />
        <div class="space-y-1">
          <h4 class="text-destructive font-medium">
            {{ t('forms.settings.dangerZone.warning') }}
          </h4>
          <p class="text-muted-foreground text-sm">
            {{ t('forms.settings.dangerZone.deleteDescription') }}
          </p>
        </div>
      </div>

      <Button
        variant="destructive"
        @click="deleteDialogOpen = true"
      >
        <Trash2 class="mr-2 h-4 w-4" />
        {{ t('forms.settings.dangerZone.deleteForm') }}
      </Button>

      <AlertDialog v-model:open="deleteDialogOpen">
        <AlertDialogContent>
          <form @submit="handleDeleteSubmit">
            <AlertDialogHeader>
              <AlertDialogTitle>
                {{ t('forms.settings.dangerZone.confirmDeleteTitle') }}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {{ t('forms.settings.dangerZone.confirmDeleteDescription', { name: formName }) }}
              </AlertDialogDescription>
            </AlertDialogHeader>

            <div class="space-y-2 py-4">
              <Label for="confirm-form-name">
                {{ t('forms.settings.dangerZone.confirmLabel', { name: formName }) }}
              </Label>
              <Input
                id="confirm-form-name"
                v-model="confirmName"
                type="text"
                :placeholder="formName"
                :disabled="isLoading"
                :class="{ 'border-destructive': hasAttemptedSubmit && error }"
              />
              <p
                v-if="hasAttemptedSubmit && error"
                class="text-destructive text-sm"
              >
                {{ error }}
              </p>
            </div>

            <AlertDialogFooter>
              <AlertDialogCancel :disabled="isLoading">
                {{ t('common.actions.cancel') }}
              </AlertDialogCancel>
              <Button
                type="submit"
                variant="destructive"
                :disabled="!canSubmitDelete || isLoading"
              >
                <Loader2
                  v-if="isLoading"
                  class="mr-2 h-4 w-4 animate-spin"
                />
                {{
                  isLoading
                    ? t('common.status.deleting')
                    : t('forms.settings.dangerZone.deleteButton')
                }}
              </Button>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>
    </template>

    <template v-else>
      <div
        class="border-destructive/50 bg-destructive/5 flex items-start gap-4 rounded-lg border p-4"
      >
        <AlertTriangle class="text-destructive mt-0.5 h-5 w-5 shrink-0" />
        <div class="space-y-1">
          <h4 class="text-destructive font-medium">
            {{ t('forms.settings.dangerZone.warning') }}
          </h4>
          <p class="text-muted-foreground text-sm">
            {{ t('forms.settings.dangerZone.leaveDescription') }}
          </p>
        </div>
      </div>

      <Button
        variant="destructive"
        @click="leaveDialogOpen = true"
      >
        <LogOut class="mr-2 h-4 w-4" />
        {{ t('forms.settings.dangerZone.leaveForm') }}
      </Button>

      <AlertDialog v-model:open="leaveDialogOpen">
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {{ t('forms.settings.dangerZone.confirmLeaveTitle') }}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {{ t('forms.settings.dangerZone.confirmLeaveDescription') }}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel :disabled="isLoading">
              {{ t('common.actions.cancel') }}
            </AlertDialogCancel>
            <Button
              variant="destructive"
              :disabled="isLoading"
              @click="handleLeaveConfirm"
            >
              <Loader2
                v-if="isLoading"
                class="mr-2 h-4 w-4 animate-spin"
              />
              {{
                isLoading ? t('common.status.leaving') : t('forms.settings.dangerZone.leaveButton')
              }}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </template>
  </div>
</template>
