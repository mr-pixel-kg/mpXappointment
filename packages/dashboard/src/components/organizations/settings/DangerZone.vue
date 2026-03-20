<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { AlertTriangle, Trash2, Loader2 } from 'lucide-vue-next';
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
import PermissionEmpty from '@/components/PermissionEmpty.vue';

const { t } = useI18n();

const props = defineProps<{
  organizationName: string;
  isLoading?: boolean;
  canDelete?: boolean;
}>();

const emit = defineEmits<{
  submit: [];
}>();

const dialogOpen = ref(false);
const confirmName = ref('');
const error = ref('');
const hasAttemptedSubmit = ref(false);

const canSubmit = computed(() => confirmName.value === props.organizationName);

watch(dialogOpen, (isOpen) => {
  if (!isOpen) {
    confirmName.value = '';
    error.value = '';
    hasAttemptedSubmit.value = false;
  }
});

function handleSubmit(e: Event) {
  e.preventDefault();
  hasAttemptedSubmit.value = true;

  if (confirmName.value !== props.organizationName) {
    error.value = t('organizations.settings.dangerZone.nameMismatch');
    return;
  }

  error.value = '';
  emit('submit');
}
</script>

<template>
  <PermissionEmpty v-if="canDelete === false" />

  <div
    v-else
    class="space-y-4"
  >
    <div
      class="border-destructive/50 bg-destructive/5 flex items-start gap-4 rounded-lg border p-4"
    >
      <AlertTriangle class="text-destructive mt-0.5 h-5 w-5 shrink-0" />
      <div class="space-y-1">
        <h4 class="text-destructive font-medium">
          {{ t('organizations.settings.dangerZone.title') }}
        </h4>
        <p class="text-muted-foreground text-sm">
          {{ t('organizations.settings.dangerZone.warning') }}
        </p>
      </div>
    </div>

    <Button
      variant="destructive"
      @click="dialogOpen = true"
    >
      <Trash2 class="mr-2 h-4 w-4" />
      {{ t('organizations.settings.dangerZone.delete') }}
    </Button>

    <AlertDialog v-model:open="dialogOpen">
      <AlertDialogContent>
        <form @submit="handleSubmit">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {{ t('organizations.settings.dangerZone.confirmTitle') }}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {{
                t('organizations.settings.dangerZone.confirmDescription', {
                  name: organizationName,
                })
              }}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div class="space-y-2 py-4">
            <Label for="confirm-name">
              {{ t('organizations.settings.dangerZone.confirmLabel', { name: organizationName }) }}
            </Label>
            <Input
              id="confirm-name"
              v-model="confirmName"
              type="text"
              :placeholder="organizationName"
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
              :disabled="!canSubmit || isLoading"
            >
              <Loader2
                v-if="isLoading"
                class="mr-2 h-4 w-4 animate-spin"
              />
              {{
                isLoading
                  ? t('common.status.deleting')
                  : t('organizations.settings.dangerZone.deleteButton')
              }}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
