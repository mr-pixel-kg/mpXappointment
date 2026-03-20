<script setup lang="ts">
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { ShieldCheck } from 'lucide-vue-next';
import type { MemberResponseDto } from '@/types';
import { OrganizationRole } from '@/types';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';

const props = defineProps<{
  open: boolean;
  member: MemberResponseDto | null;
  isUpdating: boolean;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  confirm: [newRole: string];
  cancel: [];
}>();

const { t } = useI18n();

const selectedRole = ref<string>('');

watch(
  () => props.member,
  (member) => {
    if (member) {
      selectedRole.value = member.role;
    }
  },
  { immediate: true },
);

function handleConfirm() {
  emit('confirm', selectedRole.value);
}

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
  <Dialog
    :open="props.open"
    @update:open="emit('update:open', $event)"
  >
    <DialogContent class="sm:max-w-[425px]">
      <DialogHeader>
        <DialogTitle>{{ t('admin.organizations.members.updateRoleDialog.title') }}</DialogTitle>
        <DialogDescription>
          {{
            t('admin.organizations.members.updateRoleDialog.description', { name: getMemberName() })
          }}
        </DialogDescription>
      </DialogHeader>

      <div class="grid gap-4 py-4">
        <div class="grid gap-2">
          <Label>{{ t('admin.organizations.members.role') }}</Label>
          <Select
            v-model="selectedRole"
            :disabled="isUpdating"
          >
            <SelectTrigger>
              <SelectValue :placeholder="t('admin.organizations.members.selectRole')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem :value="OrganizationRole.ADMIN">
                <div class="flex items-center gap-2">
                  <ShieldCheck class="h-4 w-4" />
                  {{ t('roles.organization.admin') }}
                </div>
              </SelectItem>
              <SelectItem :value="OrganizationRole.MEMBER">
                {{ t('roles.organization.member') }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <DialogFooter>
        <Button
          variant="outline"
          :disabled="isUpdating"
          @click="emit('cancel')"
        >
          {{ t('common.actions.cancel') }}
        </Button>
        <Button
          :disabled="isUpdating || !selectedRole"
          @click="handleConfirm"
        >
          {{ isUpdating ? t('common.status.updating') : t('common.actions.update') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
