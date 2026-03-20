<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { KeyRound } from 'lucide-vue-next';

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

const props = defineProps<{
  open: boolean;
  email: string;
  isUpdating: boolean;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  confirm: [];
  cancel: [];
}>();

const { t } = useI18n();
</script>

<template>
  <AlertDialog
    :open="props.open"
    @update:open="emit('update:open', $event)"
  >
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{{ t('admin.users.passwordResetDialog.title') }}</AlertDialogTitle>
        <AlertDialogDescription>
          {{ t('admin.users.passwordResetDialog.descriptionPrefix') }}{{ email
          }}{{ t('admin.users.passwordResetDialog.descriptionSuffix') }}
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel
          :disabled="isUpdating"
          @click="emit('cancel')"
        >
          {{ t('common.actions.cancel') }}
        </AlertDialogCancel>
        <AlertDialogAction
          :disabled="isUpdating"
          @click="emit('confirm')"
        >
          <KeyRound class="mr-2 h-4 w-4" />
          {{ t('admin.users.passwordResetDialog.confirm') }}
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
