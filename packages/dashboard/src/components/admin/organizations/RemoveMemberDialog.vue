<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { UserMinus } from 'lucide-vue-next';
import type { MemberResponseDto } from '@/types';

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
  member: MemberResponseDto | null;
  isUpdating: boolean;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  confirm: [];
  cancel: [];
}>();

const { t } = useI18n();

function getMemberName(): string {
  if (!props.member) return '';
  const user = props.member.user;
  if (user.firstName && user.lastName) {
    return `${user.firstName} ${user.lastName}`;
  }
  return user.username;
}
</script>

<template>
  <AlertDialog
    :open="props.open"
    @update:open="emit('update:open', $event)"
  >
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>
          {{
            t('admin.organizations.members.removeDialog.title')
          }}
        </AlertDialogTitle>
        <AlertDialogDescription>
          {{ t('admin.organizations.members.removeDialog.description', { name: getMemberName() }) }}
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
          <UserMinus class="mr-2 h-4 w-4" />
          {{ t('admin.organizations.members.removeDialog.confirm') }}
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
