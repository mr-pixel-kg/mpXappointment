<script setup lang="ts">
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useDebounceFn } from '@vueuse/core';
import { User, Search, X, Loader2 } from 'lucide-vue-next';
import { usersApi } from '@/api/users.api';
import type { AdminUserResponseDto } from '@/types';

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';

export interface SelectedUser {
  id: string;
  username: string;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
}

const props = defineProps<{
  modelValue?: SelectedUser | null;
}>();

const emit = defineEmits<(e: 'update:modelValue', value: SelectedUser | null) => void>();

const { t } = useI18n();

const isOpen = ref(false);
const searchQuery = ref('');
const users = ref<AdminUserResponseDto[]>([]);
const isLoading = ref(false);

function getInitials(user: AdminUserResponseDto): string {
  if (user.firstName && user.lastName) {
    return `${user.firstName[0]}${user.lastName[0]}`.toUpperCase();
  }
  return user.username.slice(0, 2).toUpperCase();
}

function getDisplayName(user: AdminUserResponseDto | SelectedUser): string {
  if (user.firstName && user.lastName) {
    return `${user.firstName} ${user.lastName}`;
  }
  return user.username;
}

async function searchUsers(query: string) {
  isLoading.value = true;
  try {
    const response = await usersApi.findAll({
      search: query || undefined,
      limit: 20,
    });
    users.value = response.items;
  } catch {
    users.value = [];
  } finally {
    isLoading.value = false;
  }
}

const debouncedSearch = useDebounceFn((query: string) => {
  void searchUsers(query);
}, 300);

watch(searchQuery, (value) => {
  debouncedSearch(value);
});

watch(isOpen, (open) => {
  if (open) {
    searchQuery.value = '';
    void searchUsers('');
  }
});

function selectUser(user: AdminUserResponseDto) {
  emit('update:modelValue', {
    id: user.id,
    username: user.username,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
  });
  isOpen.value = false;
}

function clearSelection(event: MouseEvent) {
  event.stopPropagation();
  event.preventDefault();
  emit('update:modelValue', null);
}
</script>

<template>
  <div class="relative inline-flex">
    <Popover v-model:open="isOpen">
      <PopoverTrigger as-child>
        <Button
          variant="outline"
          :class="[props.modelValue ? 'border-primary pr-8!' : '']"
        >
          <User class="mr-2 h-4 w-4 shrink-0" />
          <span class="max-w-32 truncate">
            {{ props.modelValue ? getDisplayName(props.modelValue) : t('admin.filters.allUsers') }}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        class="w-80 p-0"
        align="start"
      >
        <div class="border-b p-3">
          <div class="relative">
            <Search
              class="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
            />
            <Input
              v-model="searchQuery"
              :placeholder="t('admin.filters.searchUsers')"
              class="pl-9"
            />
          </div>
        </div>

        <ScrollArea class="h-64">
          <div
            v-if="isLoading"
            class="space-y-2 p-3"
          >
            <div
              v-for="i in 5"
              :key="i"
              class="flex items-center gap-3"
            >
              <Skeleton class="h-8 w-8 rounded-[20%]" />
              <div class="flex-1 space-y-1">
                <Skeleton class="h-4 w-24" />
                <Skeleton class="h-3 w-32" />
              </div>
            </div>
          </div>

          <div
            v-else-if="users.length === 0"
            class="text-muted-foreground p-6 text-center text-sm"
          >
            {{ t('common.labels.noResults') }}
          </div>

          <div
            v-else
            class="p-1"
          >
            <button
              v-for="user in users"
              :key="user.id"
              class="hover:bg-accent flex w-full items-center gap-3 rounded-md p-2 text-left transition-colors"
              :class="{ 'bg-accent': props.modelValue?.id === user.id }"
              @click="selectUser(user)"
            >
              <Avatar class="h-8 w-8">
                <AvatarImage
                  v-if="user.avatar?.url"
                  :src="user.avatar.url"
                  :alt="user.username"
                />
                <AvatarFallback class="text-xs">
                  {{ getInitials(user) }}
                </AvatarFallback>
              </Avatar>
              <div class="min-w-0 flex-1">
                <div class="truncate text-sm font-medium">
                  {{ getDisplayName(user) }}
                </div>
                <div class="text-muted-foreground truncate text-xs">
                  {{ user.email }}
                </div>
              </div>
            </button>
          </div>
        </ScrollArea>

        <div
          v-if="isLoading"
          class="text-muted-foreground flex items-center justify-center gap-2 border-t p-2 text-xs"
        >
          <Loader2 class="h-3 w-3 animate-spin" />
          {{ t('common.status.loading') }}
        </div>
      </PopoverContent>
    </Popover>
    <button
      v-if="props.modelValue"
      type="button"
      class="hover:text-destructive text-muted-foreground absolute top-1/2 right-2 -translate-y-1/2"
      @click="clearSelection"
    >
      <X class="h-4 w-4" />
    </button>
  </div>
</template>
