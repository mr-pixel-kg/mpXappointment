<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { MoreHorizontal, UserMinus, ShieldCheck, Users, UserPlus } from 'lucide-vue-next';
import type { CalendarMemberResponseDto, CalendarMemberQueryDto, PaginationMeta } from '@/types';
import { CalendarRole } from '@/types';
import { calendarsApi } from '@/api/calendars.api';
import { getApiErrorMessage } from '@/utils/error';
import { formatRelativeTime } from '@/utils/formatRelativeTime';
import { buildReturnState } from '@/composables/useReturnNavigation';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
  organizationId: string;
  calendarId: string;
}>();

const emit = defineEmits<{
  openAddMember: [];
}>();

const { t } = useI18n();
const route = useRoute();
const router = useRouter();

const members = ref<CalendarMemberResponseDto[]>([]);
const meta = ref<PaginationMeta | null>(null);
const query = ref<CalendarMemberQueryDto>({
  page: 1,
  limit: 5,
});
const isLoading = ref(false);
const isUpdating = ref(false);

const showRemoveDialog = ref(false);
const selectedMember = ref<CalendarMemberResponseDto | null>(null);

const currentPage = computed(() => meta.value?.currentPage ?? 1);
const totalPages = computed(() => meta.value?.totalPages ?? 1);
const canPreviousPage = computed(() => currentPage.value > 1);
const canNextPage = computed(() => currentPage.value < totalPages.value);

async function fetchMembers() {
  isLoading.value = true;
  try {
    const response = await calendarsApi.listMembers(
      props.organizationId,
      props.calendarId,
      query.value,
    );
    members.value = response.items;
    meta.value = response.meta;
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('errors.generic')));
  } finally {
    isLoading.value = false;
  }
}

function handlePreviousPage() {
  if (canPreviousPage.value) {
    query.value = { ...query.value, page: currentPage.value - 1 };
  }
}

function handleNextPage() {
  if (canNextPage.value) {
    query.value = { ...query.value, page: currentPage.value + 1 };
  }
}

function getInitials(member: CalendarMemberResponseDto): string {
  const user = member.user;
  if (user.firstName && user.lastName) {
    return `${user.firstName[0]}${user.lastName[0]}`.toUpperCase();
  }
  return user.username.slice(0, 2).toUpperCase();
}

function getFullName(member: CalendarMemberResponseDto): string {
  const user = member.user;
  return [user.firstName, user.lastName].filter(Boolean).join(' ');
}

function getRoleVariant(role: string): 'default' | 'secondary' | 'outline' {
  switch (role) {
    case CalendarRole.OWNER:
      return 'default';
    case CalendarRole.EDITOR:
      return 'secondary';
    default:
      return 'outline';
  }
}

function navigateToUser(member: CalendarMemberResponseDto) {
  router.push({
    name: 'admin-user-detail',
    params: { userId: member.user.id },
    state: buildReturnState(route),
  });
}

function openRemoveDialog(member: CalendarMemberResponseDto) {
  selectedMember.value = member;
  showRemoveDialog.value = true;
}

async function handleUpdateRole(member: CalendarMemberResponseDto, newRole: string) {
  if (newRole === member.role) return;

  isUpdating.value = true;
  try {
    await calendarsApi.updateMemberRole(props.organizationId, props.calendarId, member.id, {
      role: newRole as (typeof CalendarRole)[keyof typeof CalendarRole],
    });
    toast.success(t('admin.calendars.members.messages.roleUpdated'));
    await fetchMembers();
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('admin.calendars.members.messages.roleUpdateError')));
  } finally {
    isUpdating.value = false;
  }
}

async function handleRemoveMember() {
  if (!selectedMember.value) return;

  isUpdating.value = true;
  try {
    await calendarsApi.removeMember(
      props.organizationId,
      props.calendarId,
      selectedMember.value.id,
    );
    toast.success(t('admin.calendars.members.messages.memberRemoved'));
    showRemoveDialog.value = false;
    await fetchMembers();
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('admin.calendars.members.messages.memberRemoveError')));
  } finally {
    isUpdating.value = false;
  }
}

function getMemberName(): string {
  if (!selectedMember.value) return '';
  const user = selectedMember.value.user;
  if (user.firstName && user.lastName) {
    return `${user.firstName} ${user.lastName}`;
  }
  return user.username;
}

watch(query, fetchMembers, { deep: true });
onMounted(fetchMembers);

defineExpose({ fetchMembers });
</script>

<template>
  <Card>
    <CardHeader class="flex flex-row items-start justify-between">
      <div class="flex items-center gap-2">
        <Users class="text-muted-foreground h-5 w-5" />
        <div>
          <CardTitle>{{ t('admin.calendars.members.title') }}</CardTitle>
          <CardDescription>{{ t('admin.calendars.members.description') }}</CardDescription>
        </div>
      </div>
      <Button
        variant="outline"
        size="sm"
        @click="emit('openAddMember')"
      >
        <UserPlus class="mr-2 h-4 w-4" />
        {{ t('admin.calendars.members.addMember') }}
      </Button>
    </CardHeader>
    <CardContent>
      <div
        v-if="isLoading"
        class="space-y-3"
      >
        <Skeleton class="h-12 w-full" />
        <Skeleton class="h-12 w-full" />
        <Skeleton class="h-12 w-full" />
      </div>

      <template v-else>
        <div class="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{{ t('admin.calendars.members.member') }}</TableHead>
                <TableHead>{{ t('admin.calendars.members.role') }}</TableHead>
                <TableHead>{{ t('admin.calendars.members.added') }}</TableHead>
                <TableHead class="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              <template v-if="members.length">
                <TableRow
                  v-for="member in members"
                  :key="member.id"
                  class="cursor-pointer"
                  @click="navigateToUser(member)"
                >
                  <TableCell>
                    <div class="flex items-center gap-3">
                      <Avatar class="h-8 w-8">
                        <AvatarImage
                          v-if="member.user.avatar?.url"
                          :src="member.user.avatar.url"
                          :alt="member.user.username"
                        />
                        <AvatarFallback>{{ getInitials(member) }}</AvatarFallback>
                      </Avatar>
                      <div>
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
                  </TableCell>
                  <TableCell @click.stop>
                    <Select
                      v-if="member.role !== CalendarRole.OWNER"
                      :model-value="member.role"
                      :disabled="isUpdating"
                      @update:model-value="(v) => handleUpdateRole(member, String(v))"
                    >
                      <SelectTrigger class="h-8 w-28">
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
                    <Badge
                      v-else
                      :variant="getRoleVariant(member.role)"
                    >
                      <ShieldCheck class="mr-1 h-3 w-3" />
                      {{ t(`roles.calendar.${member.role}`) }}
                    </Badge>
                  </TableCell>
                  <TableCell class="text-muted-foreground">
                    {{ formatRelativeTime(member.createdAt) }}
                  </TableCell>
                  <TableCell
                    class="text-right"
                    @click.stop
                  >
                    <DropdownMenu v-if="member.role !== CalendarRole.OWNER">
                      <DropdownMenuTrigger as-child>
                        <Button
                          variant="ghost"
                          size="icon"
                          class="h-8 w-8"
                        >
                          <MoreHorizontal class="h-4 w-4" />
                          <span class="sr-only">{{ t('common.actions.openMenu') }}</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          class="text-destructive"
                          @click="openRemoveDialog(member)"
                        >
                          <UserMinus class="mr-2 h-4 w-4" />
                          {{ t('admin.calendars.members.removeMember') }}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              </template>
              <TableRow v-else>
                <TableCell
                  colspan="4"
                  class="text-muted-foreground h-24 text-center"
                >
                  {{ t('admin.calendars.members.noMembers') }}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>

        <div
          v-if="meta && meta.totalPages > 1"
          class="mt-4 flex items-center justify-end gap-2"
        >
          <span class="text-muted-foreground text-sm">
            {{ t('common.labels.pageOf', { current: currentPage, total: totalPages }) }}
          </span>
          <div class="flex gap-1">
            <Button
              variant="outline"
              size="sm"
              :disabled="!canPreviousPage || isLoading"
              @click="handlePreviousPage"
            >
              {{ t('common.actions.previous') }}
            </Button>
            <Button
              variant="outline"
              size="sm"
              :disabled="!canNextPage || isLoading"
              @click="handleNextPage"
            >
              {{ t('common.actions.next') }}
            </Button>
          </div>
        </div>
      </template>
    </CardContent>

    <AlertDialog v-model:open="showRemoveDialog">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{{ t('admin.calendars.members.removeDialog.title') }}</AlertDialogTitle>
          <AlertDialogDescription>
            {{ t('admin.calendars.members.removeDialog.description', { name: getMemberName() }) }}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel
            :disabled="isUpdating"
            @click="showRemoveDialog = false"
          >
            {{ t('common.actions.cancel') }}
          </AlertDialogCancel>
          <AlertDialogAction
            :disabled="isUpdating"
            class="bg-destructive hover:bg-destructive/90 text-white"
            @click="handleRemoveMember"
          >
            <UserMinus class="mr-2 h-4 w-4" />
            {{ t('admin.calendars.members.removeDialog.confirm') }}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </Card>
</template>
