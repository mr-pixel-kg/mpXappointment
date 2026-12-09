<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { UserRoundCheck } from 'lucide-vue-next';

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
  name: string;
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
        <AlertDialogTitle>
          {{ t('admin.users.impersonateDialog.title', { name: props.name }) }}
        </AlertDialogTitle>
        <AlertDialogDescription>
          {{ t('admin.users.impersonateDialog.description') }}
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
          <UserRoundCheck class="mr-2 h-4 w-4" />
          {{ t('admin.users.impersonateDialog.confirm') }}
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
