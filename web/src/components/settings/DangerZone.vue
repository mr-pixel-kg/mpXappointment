<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { AlertTriangle, Loader2 } from 'lucide-vue-next';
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
  isLoading?: boolean;
}>();

const emit = defineEmits<{
  submit: [password: string];
}>();

const dialogOpen = ref(false);
const password = ref('');
const error = ref('');
const hasAttemptedSubmit = ref(false);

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

function resetForm() {
  password.value = '';
  error.value = '';
  hasAttemptedSubmit.value = false;
}

watch(dialogOpen, () => {
  resetForm();
});

const canSubmit = computed(() => password.value.trim().length > 0);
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

    <AlertDialog v-model:open="dialogOpen">
      <AlertDialogTrigger as-child>
        <Button variant="destructive">
          {{ t('settings.danger.deleteAccount') }}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <form @submit="handleSubmit">
          <AlertDialogHeader>
            <AlertDialogTitle>{{ t('settings.danger.confirmTitle') }}</AlertDialogTitle>
            <AlertDialogDescription>
              {{ t('settings.danger.confirmDescription') }}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div class="space-y-2 py-4">
            <Label for="delete-password">{{ t('settings.danger.passwordLabel') }}</Label>
            <Input
              id="delete-password"
              v-model="password"
              type="password"
              :placeholder="t('settings.danger.passwordPlaceholder')"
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
              <Loader2 v-if="props.isLoading" class="animate-spin" />
              {{
                props.isLoading ? t('common.status.deleting') : t('settings.danger.deleteButton')
              }}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
