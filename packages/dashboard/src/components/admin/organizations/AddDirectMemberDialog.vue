<script setup lang="ts">
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { useDebounceFn } from '@vueuse/core';
import { Search, Check, Dot } from 'lucide-vue-next';
import type { AdminUserResponseDto } from '@/types';
import { OrganizationRole } from '@/types';
import { usersApi } from '@/api/users.api';
import { membershipApi } from '@/api/memberships.api';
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
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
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
  added: [];
}>();

const { t } = useI18n();

const searchInput = ref('');
const users = ref<AdminUserResponseDto[]>([]);
const isSearching = ref(false);
const isAdding = ref(false);
const selectedUser = ref<AdminUserResponseDto | null>(null);
const selectedRole = ref<string>(OrganizationRole.MEMBER);

const debouncedSearch = useDebounceFn(async (query: string) => {
  if (!query.trim()) {
    users.value = [];
    return;
  }

  isSearching.value = true;
  try {
    const response = await usersApi.findAll({
      search: query,
      limit: 10,
    });
    users.value = response.items;
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('errors.generic')));
  } finally {
    isSearching.value = false;
  }
}, 300);

watch(searchInput, (value) => {
  debouncedSearch(value);
});

watch(
  () => props.open,
  (open) => {
    if (!open) {
      searchInput.value = '';
      users.value = [];
      selectedUser.value = null;
      selectedRole.value = OrganizationRole.MEMBER;
    }
  },
);

function getInitials(user: AdminUserResponseDto): string {
  if (user.firstName && user.lastName) {
    return `${user.firstName[0]}${user.lastName[0]}`.toUpperCase();
  }
  return user.username.slice(0, 2).toUpperCase();
}

function getFullName(user: AdminUserResponseDto): string {
  return [user.firstName, user.lastName].filter(Boolean).join(' ');
}

function selectUser(user: AdminUserResponseDto) {
  selectedUser.value = user;
}

async function handleAdd() {
  if (!selectedUser.value) return;

  isAdding.value = true;
  try {
    await membershipApi.add(props.organizationId, {
      userId: selectedUser.value.id,
      role: selectedRole.value as OrganizationRole,
    });
    toast.success(t('admin.organizations.addMember.success'));
    emit('added');
    emit('update:open', false);
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('admin.organizations.addMember.error')));
  } finally {
    isAdding.value = false;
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
    <DialogContent class="sm:max-w-125">
      <DialogHeader>
        <DialogTitle>{{ t('admin.organizations.addMember.title') }}</DialogTitle>
        <DialogDescription>
          {{ t('admin.organizations.addMember.description') }}
        </DialogDescription>
      </DialogHeader>

      <div class="grid gap-4 py-4">
        <div class="grid gap-2">
          <Label>{{ t('admin.organizations.addMember.searchLabel') }}</Label>
          <div class="relative">
            <Search
              class="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
            />
            <Input
              v-model="searchInput"
              :placeholder="t('admin.organizations.addMember.searchPlaceholder')"
              class="pl-10"
              :disabled="isAdding"
            />
          </div>
        </div>

        <div
          v-if="isSearching"
          class="space-y-2"
        >
          <Skeleton class="h-12 w-full" />
          <Skeleton class="h-12 w-full" />
        </div>

        <ScrollArea
          v-else-if="users.length > 0"
          class="h-48"
        >
          <div class="space-y-1">
            <button
              v-for="user in users"
              :key="user.id"
              type="button"
              class="hover:bg-muted flex w-full items-center justify-between rounded-md p-2"
              :class="selectedUser?.id === user.id ? 'bg-muted' : ''"
              @click="selectUser(user)"
            >
              <div class="flex items-center gap-3">
                <Avatar class="h-8 w-8">
                  <AvatarImage
                    v-if="user.avatar?.url"
                    :src="user.avatar.url"
                    :alt="user.username"
                  />
                  <AvatarFallback>{{ getInitials(user) }}</AvatarFallback>
                </Avatar>
                <div class="text-left">
                  <div class="font-medium">
                    {{ user.username }}
                  </div>
                  <div class="text-muted-foreground text-sm">
                    <span v-if="getFullName(user)">{{ getFullName(user) }}<Dot /> </span>
                    {{ user.email }}
                  </div>
                </div>
              </div>
              <Check
                v-if="selectedUser?.id === user.id"
                class="text-primary h-4 w-4"
              />
            </button>
          </div>
        </ScrollArea>

        <div
          v-else-if="searchInput.trim() && !isSearching"
          class="text-muted-foreground py-8 text-center"
        >
          {{ t('admin.organizations.addMember.noResults') }}
        </div>

        <div
          v-if="selectedUser"
          class="grid gap-2 border-t pt-2"
        >
          <Label>{{ t('admin.organizations.addMember.roleLabel') }}</Label>
          <Select
            v-model="selectedRole"
            :disabled="isAdding"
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
            {{ t('admin.organizations.addMember.roleDescription') }}
          </p>
        </div>
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          :disabled="isAdding"
          @click="handleCancel"
        >
          {{ t('common.actions.cancel') }}
        </Button>
        <Button
          :disabled="isAdding || !selectedUser"
          @click="handleAdd"
        >
          {{ isAdding ? t('common.status.adding') : t('admin.organizations.addMember.add') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
