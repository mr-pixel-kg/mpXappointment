<script setup lang="ts">
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { useDebounceFn } from '@vueuse/core';
import { Search, Check } from 'lucide-vue-next';
import type { MemberResponseDto } from '@/types';
import { CalendarRole } from '@/types';
import { membershipApi } from '@/api/memberships.api';
import { calendarsApi } from '@/api/calendars.api';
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
  calendarId: string;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  added: [];
}>();

const { t } = useI18n();

const searchInput = ref('');
const members = ref<MemberResponseDto[]>([]);
const isSearching = ref(false);
const isAdding = ref(false);
const selectedMember = ref<MemberResponseDto | null>(null);
const selectedRole = ref<string>(CalendarRole.VIEWER);

const debouncedSearch = useDebounceFn(async (query: string) => {
  if (!query.trim()) {
    members.value = [];
    return;
  }

  isSearching.value = true;
  try {
    const response = await membershipApi.list(props.organizationId, {
      search: query,
      limit: 10,
    });
    members.value = response.items;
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
      members.value = [];
      selectedMember.value = null;
      selectedRole.value = CalendarRole.VIEWER;
    }
  },
);

function getInitials(member: MemberResponseDto): string {
  const user = member.user;
  if (user.firstName && user.lastName) {
    return `${user.firstName[0]}${user.lastName[0]}`.toUpperCase();
  }
  return user.username.slice(0, 2).toUpperCase();
}

function getFullName(member: MemberResponseDto): string {
  const user = member.user;
  return [user.firstName, user.lastName].filter(Boolean).join(' ');
}

function selectMember(member: MemberResponseDto) {
  selectedMember.value = member;
}

async function handleAdd() {
  if (!selectedMember.value) return;

  isAdding.value = true;
  try {
    await calendarsApi.addMember(props.organizationId, props.calendarId, {
      userId: selectedMember.value.user.id,
      role: selectedRole.value as (typeof CalendarRole)[keyof typeof CalendarRole],
    });
    toast.success(t('calendars.settings.messages.memberAdded'));
    emit('added');
    emit('update:open', false);
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('calendars.settings.messages.memberAddError')));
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
        <DialogTitle>{{ t('admin.calendars.addMember.title') }}</DialogTitle>
        <DialogDescription>
          {{ t('admin.calendars.addMember.description') }}
        </DialogDescription>
      </DialogHeader>

      <div class="grid gap-4 py-4">
        <div class="grid gap-2">
          <Label>{{ t('admin.calendars.addMember.searchLabel') }}</Label>
          <div class="relative">
            <Search
              class="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
            />
            <Input
              v-model="searchInput"
              :placeholder="t('admin.calendars.addMember.searchPlaceholder')"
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
          v-else-if="members.length > 0"
          class="h-48"
        >
          <div class="space-y-1">
            <button
              v-for="member in members"
              :key="member.id"
              type="button"
              class="hover:bg-muted flex w-full items-center justify-between rounded-md p-2"
              :class="selectedMember?.id === member.id ? 'bg-muted' : ''"
              @click="selectMember(member)"
            >
              <div class="flex items-center gap-3">
                <Avatar class="h-8 w-8">
                  <AvatarImage
                    v-if="member.user.avatar?.url"
                    :src="member.user.avatar.url"
                    :alt="member.user.username"
                  />
                  <AvatarFallback>{{ getInitials(member) }}</AvatarFallback>
                </Avatar>
                <div class="text-left">
                  <div class="font-medium">
                    {{ member.user.username }}
                  </div>
                  <div
                    v-if="getFullName(member)"
                    class="text-muted-foreground text-sm"
                  >
                    {{ getFullName(member) }}
                  </div>
                </div>
              </div>
              <Check
                v-if="selectedMember?.id === member.id"
                class="text-primary h-4 w-4"
              />
            </button>
          </div>
        </ScrollArea>

        <div
          v-else-if="searchInput.trim() && !isSearching"
          class="text-muted-foreground py-8 text-center"
        >
          {{ t('admin.calendars.addMember.noResults') }}
        </div>

        <div
          v-if="selectedMember"
          class="grid gap-2 border-t pt-2"
        >
          <Label>{{ t('admin.calendars.addMember.roleLabel') }}</Label>
          <Select
            v-model="selectedRole"
            :disabled="isAdding"
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem :value="CalendarRole.EDITOR">
                {{ t('roles.calendar.editor') }}
              </SelectItem>
              <SelectItem :value="CalendarRole.VIEWER">
                {{ t('roles.calendar.viewer') }}
              </SelectItem>
            </SelectContent>
          </Select>
          <p class="text-muted-foreground text-sm">
            {{ t('admin.calendars.addMember.roleDescription') }}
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
          :disabled="isAdding || !selectedMember"
          @click="handleAdd"
        >
          {{ isAdding ? t('common.status.adding') : t('admin.calendars.addMember.add') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
