<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { PowerOff } from 'lucide-vue-next';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';

defineProps<{
  open: boolean;
  instanceId: string | null;
  isUpdating: boolean;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  confirm: [];
}>();

const { t } = useI18n();
</script>

<template>
  <AlertDialog
    :open="open"
    @update:open="emit('update:open', $event)"
  >
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{{ t('admin.bookingRegistry.actions.decommission') }}</AlertDialogTitle>
        <AlertDialogDescription>
          {{ t('admin.bookingRegistry.actions.decommissionConfirm') }}
        </AlertDialogDescription>
      </AlertDialogHeader>

      <AlertDialogFooter>
        <Button
          variant="outline"
          :disabled="isUpdating"
          @click="emit('update:open', false)"
        >
          {{ t('common.actions.cancel') }}
        </Button>
        <Button
          variant="destructive"
          :disabled="isUpdating"
          @click="emit('confirm')"
        >
          <PowerOff class="mr-2 h-4 w-4" />
          {{ t('admin.bookingRegistry.actions.decommission') }}
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
