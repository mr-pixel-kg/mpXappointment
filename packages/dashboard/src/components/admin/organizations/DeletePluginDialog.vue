<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Trash2 } from 'lucide-vue-next';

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
  pluginId: string | null;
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
        <AlertDialogTitle>{{ t('admin.organizations.deletePluginDialog.title') }}</AlertDialogTitle>
        <AlertDialogDescription>
          {{ t('admin.organizations.deletePluginDialog.descriptionPrefix') }}{{ pluginId
          }}{{ t('admin.organizations.deletePluginDialog.descriptionSuffix') }}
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
          class="bg-destructive hover:bg-destructive/90 text-white"
          @click="emit('confirm')"
        >
          <Trash2 class="mr-2 h-4 w-4" />
          {{ t('admin.organizations.deletePluginDialog.confirm') }}
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
