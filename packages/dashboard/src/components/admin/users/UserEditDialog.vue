<script setup lang="ts">
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { ShieldCheck } from 'lucide-vue-next';
import type { AdminUserDetailResponseDto, AdminUpdateUserDto } from '@/types';
import { Role } from '@/types';
import { usersApi } from '@/api/users.api';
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
  user: AdminUserDetailResponseDto | null;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  updated: [];
}>();

const { t } = useI18n();

const isUpdating = ref(false);
const formData = ref({
  username: '',
  firstName: '',
  lastName: '',
  email: '',
  role: '' as string,
});

watch(
  () => props.user,
  (user) => {
    if (user) {
      formData.value = {
        username: user.username,
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email,
        role: user.role,
      };
    }
  },
  { immediate: true },
);

async function handleSubmit() {
  if (!props.user) return;

  isUpdating.value = true;
  try {
    const updateDto: AdminUpdateUserDto = {};

    if (formData.value.username !== props.user.username) {
      updateDto.username = formData.value.username;
    }
    if (formData.value.firstName !== (props.user.firstName || '')) {
      updateDto.firstName = formData.value.firstName || undefined;
    }
    if (formData.value.lastName !== (props.user.lastName || '')) {
      updateDto.lastName = formData.value.lastName || undefined;
    }
    if (formData.value.email !== props.user.email) {
      updateDto.email = formData.value.email;
    }
    if (formData.value.role !== props.user.role) {
      updateDto.role = formData.value.role as (typeof Role)[keyof typeof Role];
    }

    if (Object.keys(updateDto).length === 0) {
      emit('update:open', false);
      return;
    }

    await usersApi.updateUser(props.user.id, updateDto);
    toast.success(t('admin.users.edit.success'));
    emit('updated');
    emit('update:open', false);
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('admin.users.edit.error')));
  } finally {
    isUpdating.value = false;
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
        <DialogTitle>{{ t('admin.users.edit.title') }}</DialogTitle>
        <DialogDescription>
          {{ t('admin.users.edit.description') }}
        </DialogDescription>
      </DialogHeader>

      <form @submit.prevent="handleSubmit">
        <div class="grid gap-4 py-4">
          <div class="grid gap-2">
            <Label for="username">{{ t('admin.users.edit.username') }}</Label>
            <Input
              id="username"
              v-model="formData.username"
              :disabled="isUpdating"
              :placeholder="t('admin.users.edit.usernamePlaceholder')"
            />
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div class="grid gap-2">
              <Label for="firstName">{{ t('admin.users.edit.firstName') }}</Label>
              <Input
                id="firstName"
                v-model="formData.firstName"
                :disabled="isUpdating"
                :placeholder="t('admin.users.edit.firstNamePlaceholder')"
              />
            </div>
            <div class="grid gap-2">
              <Label for="lastName">{{ t('admin.users.edit.lastName') }}</Label>
              <Input
                id="lastName"
                v-model="formData.lastName"
                :disabled="isUpdating"
                :placeholder="t('admin.users.edit.lastNamePlaceholder')"
              />
            </div>
          </div>

          <div class="grid gap-2">
            <Label for="email">{{ t('admin.users.edit.email') }}</Label>
            <Input
              id="email"
              v-model="formData.email"
              type="email"
              :disabled="isUpdating"
              :placeholder="t('admin.users.edit.emailPlaceholder')"
            />
            <p class="text-muted-foreground text-sm">
              {{ t('admin.users.edit.emailNote') }}
            </p>
          </div>

          <div class="grid gap-2">
            <Label for="role">{{ t('admin.users.edit.role') }}</Label>
            <Select
              v-model="formData.role"
              :disabled="isUpdating"
            >
              <SelectTrigger>
                <SelectValue :placeholder="t('admin.users.edit.rolePlaceholder')" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem :value="Role.ADMIN">
                  <div class="flex items-center gap-2">
                    <ShieldCheck class="h-4 w-4" />
                    {{ t('roles.admin') }}
                  </div>
                </SelectItem>
                <SelectItem :value="Role.USER">
                  {{ t('roles.user') }}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            :disabled="isUpdating"
            @click="handleCancel"
          >
            {{ t('common.actions.cancel') }}
          </Button>
          <Button
            type="submit"
            :disabled="isUpdating"
          >
            {{ isUpdating ? t('common.status.saving') : t('common.actions.saveChanges') }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
