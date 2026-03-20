<script setup lang="ts">
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { Trash2 } from 'lucide-vue-next';
import type { OrganizationResponseDto } from '@/types';

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const props = defineProps<{
  open: boolean;
  organization: OrganizationResponseDto | null;
  isDeleting: boolean;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  confirm: [];
  cancel: [];
}>();

const { t } = useI18n();

const confirmName = ref('');

watch(
  () => props.open,
  (open) => {
    if (!open) {
      confirmName.value = '';
    }
  },
);

const isConfirmValid = () => confirmName.value === props.organization?.name;
</script>

<template>
  <AlertDialog
    :open="props.open"
    @update:open="emit('update:open', $event)"
  >
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{{ t('admin.organizations.delete.title') }}</AlertDialogTitle>
        <AlertDialogDescription>
          {{ t('admin.organizations.delete.description') }}
        </AlertDialogDescription>
      </AlertDialogHeader>

      <div class="grid gap-4 py-4">
        <div class="border-destructive/50 bg-destructive/5 rounded-lg border p-4">
          <p class="text-destructive text-sm font-medium">
            {{ t('admin.organizations.delete.warning') }}
          </p>
        </div>

        <div class="grid gap-2">
          <Label for="confirmName">
            {{ t('admin.organizations.delete.confirmLabel', { name: organization?.name }) }}
          </Label>
          <Input
            id="confirmName"
            v-model="confirmName"
            :disabled="isDeleting"
            :placeholder="organization?.name"
          />
        </div>
      </div>

      <AlertDialogFooter>
        <Button
          variant="outline"
          :disabled="isDeleting"
          @click="emit('cancel')"
        >
          {{ t('common.actions.cancel') }}
        </Button>
        <Button
          variant="destructive"
          :disabled="isDeleting || !isConfirmValid()"
          @click="emit('confirm')"
        >
          <Trash2 class="mr-2 h-4 w-4" />
          {{ t('admin.organizations.delete.confirm') }}
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
