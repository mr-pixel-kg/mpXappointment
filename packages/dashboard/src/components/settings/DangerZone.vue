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

const { t } = useI18n();

defineProps<{
  isLoading?: boolean;
}>();

const emit = defineEmits<{
  submit: [password: string];
}>();

const dialogOpen = ref(false);
const password = ref('');
const error = ref('');
const hasAttemptedSubmit = ref(false);

const canSubmit = computed(() => password.value.trim().length > 0);

watch(dialogOpen, (isOpen) => {
  if (!isOpen) {
    password.value = '';
    error.value = '';
    hasAttemptedSubmit.value = false;
  }
});

function handleSubmit(e: Event) {
  e.preventDefault();
  hasAttemptedSubmit.value = true;

  if (!password.value.trim()) {
    error.value = t('validation.required', { field: t('auth.login.password') });
    return;
  }

  error.value = '';
  emit('submit', password.value);
}
</script>

<template>
  <div class="space-y-4">
    <div
      class="border-destructive/50 bg-destructive/5 flex items-start gap-4 rounded-lg border p-4"
    >
      <AlertTriangle class="text-destructive mt-0.5 h-5 w-5 shrink-0" />
      <div class="space-y-1">
        <h4 class="text-destructive font-medium">
          {{ t('settings.danger.deleteAccount') }}
        </h4>
        <p class="text-muted-foreground text-sm">
          {{ t('settings.danger.deleteAccountWarning') }}
        </p>
      </div>
    </div>

    <Button
      variant="destructive"
      @click="dialogOpen = true"
    >
      <Trash2 class="mr-2 h-4 w-4" />
      {{ t('settings.danger.deleteAccount') }}
    </Button>

    <AlertDialog v-model:open="dialogOpen">
      <AlertDialogContent>
        <form @submit="handleSubmit">
          <AlertDialogHeader>
            <AlertDialogTitle>{{ t('settings.danger.confirmTitle') }}</AlertDialogTitle>
            <AlertDialogDescription>
              {{ t('settings.danger.confirmDescription') }}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div class="space-y-2 py-4">
            <Label for="confirm-password">
              {{ t('settings.danger.passwordLabel') }}
            </Label>
            <Input
              id="confirm-password"
              v-model="password"
              type="password"
              :placeholder="t('settings.danger.passwordPlaceholder')"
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
              {{ isLoading ? t('common.status.deleting') : t('settings.danger.deleteButton') }}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
