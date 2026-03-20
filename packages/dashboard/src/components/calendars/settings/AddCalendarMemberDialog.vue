<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useDebounceFn } from '@vueuse/core';
import { storeToRefs } from 'pinia';
import { Loader2, Search, UserPlus } from 'lucide-vue-next';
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
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { organizationsApi } from '@/api/organizations.api';
import { useOrganizationStore } from '@/stores/organization.store';
import type { MemberResponseDto, CalendarRole } from '@/types';

const { t } = useI18n();

const props = defineProps<{
  open: boolean;
  isLoading?: boolean;
  currentUserRole: CalendarRole | null;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  submit: [data: { userId: string; role: Exclude<CalendarRole, 'owner'> }];
}>();

const organizationStore = useOrganizationStore();
const { currentOrganizationId } = storeToRefs(organizationStore);

const searchQuery = ref('');
const searchResults = ref<MemberResponseDto[]>([]);
const searchLoading = ref(false);
const selectedUser = ref<MemberResponseDto | null>(null);
const selectedRole = ref<Exclude<CalendarRole, 'owner'>>('viewer');

const canAssignEditor = computed(() => {
  return props.currentUserRole === 'owner' || props.currentUserRole === 'editor';
});

const debouncedSearch = useDebounceFn(async (query: string) => {
  if (!currentOrganizationId.value || !query.trim()) {
    searchResults.value = [];
    return;
  }

  searchLoading.value = true;
  try {
    const response = await organizationsApi.listMembers(currentOrganizationId.value, {
      search: query.trim(),
      limit: 10,
    });
    searchResults.value = response.items;
  } catch {
    searchResults.value = [];
  } finally {
    searchLoading.value = false;
  }
}, 300);

watch(searchQuery, (query) => {
  if (query.trim()) {
    debouncedSearch(query);
  } else {
    searchResults.value = [];
  }
});

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) {
      resetForm();
    }
  },
);

function resetForm() {
  searchQuery.value = '';
  searchResults.value = [];
  selectedUser.value = null;
  selectedRole.value = 'viewer';
}

function getUserInitials(user: MemberResponseDto['user']): string {
  if (user.firstName?.[0]) {
    return user.firstName[0].toUpperCase() + (user.lastName?.[0]?.toUpperCase() ?? '');
  }
  return user.username?.[0]?.toUpperCase() ?? 'U';
}

function getFullName(user: MemberResponseDto['user']): string {
  if (user.firstName || user.lastName) {
    return [user.firstName, user.lastName].filter(Boolean).join(' ');
  }
  return user.username;
}

function selectUser(member: MemberResponseDto) {
  selectedUser.value = member;
  searchQuery.value = '';
  searchResults.value = [];
}

function clearSelection() {
  selectedUser.value = null;
}

function close() {
  emit('update:open', false);
}

function handleSubmit() {
  if (!selectedUser.value) return;
  emit('submit', {
    userId: selectedUser.value.user.id,
    role: selectedRole.value,
  });
}

const canSubmit = computed(() => !!selectedUser.value && !props.isLoading);
</script>

<template>
  <Dialog
    :open="open"
    @update:open="close"
  >
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{{ t('calendars.settings.addMemberDialog.title') }}</DialogTitle>
        <DialogDescription>
          {{ t('calendars.settings.addMemberDialog.description') }}
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-4 py-4">
        <div
          v-if="!selectedUser"
          class="space-y-2"
        >
          <Label>{{ t('calendars.settings.addMemberDialog.searchLabel') }}</Label>
          <div class="relative">
            <Search
              class="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
            />
            <Input
              v-model="searchQuery"
              type="text"
              :placeholder="t('calendars.settings.addMemberDialog.searchPlaceholder')"
              class="pl-9"
              :disabled="props.isLoading"
            />
          </div>

          <div
            v-if="searchLoading"
            class="space-y-2 pt-2"
          >
            <Skeleton class="h-12 w-full" />
            <Skeleton class="h-12 w-full" />
          </div>

          <ScrollArea
            v-else-if="searchResults.length > 0"
            class="h-48 rounded-md border"
          >
            <div class="p-2">
              <button
                v-for="member in searchResults"
                :key="member.id"
                type="button"
                class="hover:bg-muted flex w-full items-center gap-3 rounded-md p-2 text-left transition-colors"
                @click="selectUser(member)"
              >
                <Avatar class="h-8 w-8">
                  <AvatarImage
                    :src="member.user.avatar?.url ?? ''"
                    alt="Avatar"
                  />
                  <AvatarFallback>{{ getUserInitials(member.user) }}</AvatarFallback>
                </Avatar>
                <div class="min-w-0 flex-1">
                  <p class="truncate font-medium">
                    {{ getFullName(member.user) }}
                  </p>
                  <p class="text-muted-foreground truncate text-sm">
                    {{ member.user.email }}
                  </p>
                </div>
              </button>
            </div>
          </ScrollArea>

          <p
            v-else-if="searchQuery.trim() && !searchLoading"
            class="text-muted-foreground py-4 text-center text-sm"
          >
            {{ t('calendars.settings.addMemberDialog.noResults') }}
          </p>
        </div>

        <div
          v-else
          class="space-y-4"
        >
          <Label>{{ t('calendars.settings.addMemberDialog.selectedUser') }}</Label>
          <div class="bg-muted/50 flex items-center gap-3 rounded-lg border p-3">
            <Avatar class="h-10 w-10">
              <AvatarImage
                :src="selectedUser.user.avatar?.url ?? ''"
                alt="Avatar"
              />
              <AvatarFallback>{{ getUserInitials(selectedUser.user) }}</AvatarFallback>
            </Avatar>
            <div class="min-w-0 flex-1">
              <p class="truncate font-medium">
                {{ getFullName(selectedUser.user) }}
              </p>
              <p class="text-muted-foreground truncate text-sm">
                {{ selectedUser.user.email }}
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              @click="clearSelection"
            >
              {{ t('common.actions.change') }}
            </Button>
          </div>
        </div>

        <div
          v-if="selectedUser"
          class="space-y-2"
        >
          <Label for="member-role">{{ t('calendars.settings.addMemberDialog.roleLabel') }}</Label>
          <Select
            v-model="selectedRole"
            :disabled="props.isLoading"
          >
            <SelectTrigger id="member-role">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="viewer">
                {{ t('roles.calendar.viewer') }}
              </SelectItem>
              <SelectItem
                v-if="canAssignEditor"
                value="editor"
              >
                {{ t('roles.calendar.editor') }}
              </SelectItem>
            </SelectContent>
          </Select>
          <p class="text-muted-foreground text-sm">
            {{ t('calendars.settings.addMemberDialog.roleDescription') }}
          </p>
        </div>
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          :disabled="props.isLoading"
          @click="close"
        >
          {{ t('common.actions.cancel') }}
        </Button>
        <Button
          :disabled="!canSubmit"
          @click="handleSubmit"
        >
          <Loader2
            v-if="props.isLoading"
            class="mr-2 h-4 w-4 animate-spin"
          />
          <UserPlus
            v-else
            class="mr-2 h-4 w-4"
          />
          {{
            props.isLoading
              ? t('common.status.adding')
              : t('calendars.settings.addMemberDialog.add')
          }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
