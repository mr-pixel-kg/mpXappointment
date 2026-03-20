<script setup lang="ts">
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { OrganizationRole } from '@/types';
import { organizationsApi } from '@/api/organizations.api';
import { getApiErrorMessage } from '@/utils/error';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const props = defineProps<{
  open: boolean;
  organizationId: string;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  invited: [];
}>();

const { t } = useI18n();

const isSubmitting = ref(false);
const email = ref('');
const role = ref<string>(OrganizationRole.MEMBER);

watch(
  () => props.open,
  (open) => {
    if (!open) {
      email.value = '';
      role.value = OrganizationRole.MEMBER;
    }
  },
);

async function handleSubmit() {
  if (!email.value.trim()) return;

  isSubmitting.value = true;
  try {
    await organizationsApi.createInvitation(props.organizationId, {
      email: email.value.trim(),
      role: role.value as OrganizationRole,
    });
    toast.success(t('admin.organizations.inviteMember.success'));
    emit('invited');
    emit('update:open', false);
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('admin.organizations.inviteMember.error')));
  } finally {
    isSubmitting.value = false;
  }
}

function handleCancel() {
  emit('update:open', false);
}
</script>

<template>
  <Dialog
    :open="props.open"
    @update:open="emit('update:open', $event)"
  >
    <DialogContent class="sm:max-w-[500px]">
      <DialogHeader>
        <DialogTitle>{{ t('admin.organizations.inviteMember.title') }}</DialogTitle>
        <DialogDescription>
          {{ t('admin.organizations.inviteMember.description') }}
        </DialogDescription>
      </DialogHeader>

      <form @submit.prevent="handleSubmit">
        <div class="grid gap-4 py-4">
          <div class="grid gap-2">
            <Label for="email">{{ t('admin.organizations.inviteMember.email') }}</Label>
            <Input
              id="email"
              v-model="email"
              type="email"
              :disabled="isSubmitting"
              :placeholder="t('admin.organizations.inviteMember.emailPlaceholder')"
            />
          </div>

          <div class="grid gap-2">
            <Label>{{ t('admin.organizations.inviteMember.roleLabel') }}</Label>
            <Select
              v-model="role"
              :disabled="isSubmitting"
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem :value="OrganizationRole.ADMIN">
                  {{ t('roles.organization.admin') }}
                </SelectItem>
                <SelectItem :value="OrganizationRole.MEMBER">
                  {{ t('roles.organization.member') }}
                </SelectItem>
              </SelectContent>
            </Select>
            <p class="text-muted-foreground text-sm">
              {{ t('admin.organizations.inviteMember.roleDescription') }}
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            :disabled="isSubmitting"
            @click="handleCancel"
          >
            {{ t('common.actions.cancel') }}
          </Button>
          <Button
            type="submit"
            :disabled="isSubmitting || !email.trim()"
          >
            {{
              isSubmitting ? t('common.status.sending') : t('admin.organizations.inviteMember.send')
            }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
