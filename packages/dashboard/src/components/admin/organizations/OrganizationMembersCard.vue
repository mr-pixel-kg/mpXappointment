<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { MoreHorizontal, UserMinus, ShieldCheck, Users, UserPlus, Crown } from 'lucide-vue-next';
import type { MemberResponseDto, MembershipQueryDto, PaginationMeta } from '@/types';
import { OrganizationRole } from '@/types';
import { membershipApi } from '@/api/memberships.api';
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

import UpdateMemberRoleDialog from './UpdateMemberRoleDialog.vue';
import RemoveMemberDialog from './RemoveMemberDialog.vue';

const props = defineProps<{
  organizationId: string;
}>();

const emit = defineEmits<{
  openInviteMember: [];
  openAddMember: [];
  ownershipTransferred: [];
}>();

const { t } = useI18n();
const route = useRoute();
const router = useRouter();

const members = ref<MemberResponseDto[]>([]);
const meta = ref<PaginationMeta | null>(null);
const query = ref<MembershipQueryDto>({
  page: 1,
  limit: 5,
});
const isLoading = ref(false);
const isUpdating = ref(false);

const showUpdateRoleDialog = ref(false);
const showRemoveDialog = ref(false);
const showTransferDialog = ref(false);
const selectedMember = ref<MemberResponseDto | null>(null);

const currentPage = computed(() => meta.value?.currentPage ?? 1);
const totalPages = computed(() => meta.value?.totalPages ?? 1);
const canPreviousPage = computed(() => currentPage.value > 1);
const canNextPage = computed(() => currentPage.value < totalPages.value);

async function fetchMembers() {
  isLoading.value = true;
  try {
    const response = await membershipApi.list(props.organizationId, query.value);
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

function getRoleVariant(role: string): 'default' | 'secondary' | 'outline' {
  switch (role) {
    case OrganizationRole.OWNER:
      return 'default';
    case OrganizationRole.ADMIN:
      return 'secondary';
    default:
      return 'outline';
  }
}

function navigateToUser(member: MemberResponseDto) {
  router.push({
    name: 'admin-user-detail',
    params: { userId: member.user.id },
    state: buildReturnState(route),
  });
}

function openUpdateRoleDialog(member: MemberResponseDto) {
  selectedMember.value = member;
  showUpdateRoleDialog.value = true;
}

function openRemoveDialog(member: MemberResponseDto) {
  selectedMember.value = member;
  showRemoveDialog.value = true;
}

function openTransferDialog(member: MemberResponseDto) {
  selectedMember.value = member;
  showTransferDialog.value = true;
}

async function handleUpdateRole(newRole: string) {
  if (!selectedMember.value) return;

  isUpdating.value = true;
  try {
    await membershipApi.updateRole(props.organizationId, selectedMember.value.id, {
      role: newRole as (typeof OrganizationRole)[keyof typeof OrganizationRole],
    });
    toast.success(t('organizations.settings.messages.roleUpdated'));
    showUpdateRoleDialog.value = false;
    await fetchMembers();
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('organizations.settings.messages.roleUpdateError')));
  } finally {
    isUpdating.value = false;
  }
}

async function handleRemoveMember() {
  if (!selectedMember.value) return;

  isUpdating.value = true;
  try {
    await membershipApi.remove(props.organizationId, selectedMember.value.id);
    toast.success(t('organizations.settings.messages.memberRemoved'));
    showRemoveDialog.value = false;
    await fetchMembers();
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('organizations.settings.messages.memberRemoveError')));
  } finally {
    isUpdating.value = false;
  }
}

async function handleTransferOwnership() {
  if (!selectedMember.value) return;

  isUpdating.value = true;
  try {
    await membershipApi.transferOwnership(props.organizationId, selectedMember.value.id);
    toast.success(t('admin.organizations.members.transferSuccess'));
    showTransferDialog.value = false;
    await fetchMembers();
    emit('ownershipTransferred');
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('admin.organizations.members.transferError')));
  } finally {
    isUpdating.value = false;
  }
}

watch(query, fetchMembers, { deep: true });
onMounted(fetchMembers);
</script>

<template>
  <Card>
    <CardHeader class="flex flex-row items-start justify-between">
      <div class="flex items-center gap-2">
        <Users class="text-muted-foreground h-5 w-5" />
        <div>
          <CardTitle>{{ t('admin.organizations.members.title') }}</CardTitle>
          <CardDescription>{{ t('admin.organizations.members.description') }}</CardDescription>
        </div>
      </div>
      <div class="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          @click="emit('openAddMember')"
        >
          <UserPlus class="mr-2 h-4 w-4" />
          {{ t('admin.organizations.members.addMember') }}
        </Button>
        <Button
          variant="outline"
          size="sm"
          @click="emit('openInviteMember')"
        >
          <UserPlus class="mr-2 h-4 w-4" />
          {{ t('admin.organizations.members.inviteMember') }}
        </Button>
      </div>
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
                <TableHead>{{ t('admin.organizations.members.member') }}</TableHead>
                <TableHead>{{ t('admin.organizations.members.role') }}</TableHead>
                <TableHead>{{ t('admin.organizations.members.joined') }}</TableHead>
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
                  <TableCell>
                    <Badge :variant="getRoleVariant(member.role)">
                      <ShieldCheck
                        v-if="member.role === OrganizationRole.OWNER"
                        class="mr-1 h-3 w-3"
                      />
                      {{ t(`roles.organization.${member.role}`) }}
                    </Badge>
                  </TableCell>
                  <TableCell class="text-muted-foreground">
                    {{ formatRelativeTime(member.createdAt) }}
                  </TableCell>
                  <TableCell
                    class="text-right"
                    @click.stop
                  >
                    <DropdownMenu v-if="member.role !== OrganizationRole.OWNER">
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
                        <DropdownMenuItem @click="openUpdateRoleDialog(member)">
                          <ShieldCheck class="mr-2 h-4 w-4" />
                          {{ t('admin.organizations.members.changeRole') }}
                        </DropdownMenuItem>
                        <DropdownMenuItem @click="openTransferDialog(member)">
                          <Crown class="mr-2 h-4 w-4" />
                          {{ t('admin.organizations.members.transferOwnership') }}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          class="text-destructive"
                          @click="openRemoveDialog(member)"
                        >
                          <UserMinus class="mr-2 h-4 w-4" />
                          {{ t('admin.organizations.members.removeMember') }}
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
                  {{ t('admin.organizations.members.noMembers') }}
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

    <UpdateMemberRoleDialog
      v-model:open="showUpdateRoleDialog"
      :member="selectedMember"
      :is-updating="isUpdating"
      @confirm="handleUpdateRole"
      @cancel="showUpdateRoleDialog = false"
    />

    <RemoveMemberDialog
      v-model:open="showRemoveDialog"
      :member="selectedMember"
      :is-updating="isUpdating"
      @confirm="handleRemoveMember"
      @cancel="showRemoveDialog = false"
    />

    <AlertDialog
      :open="showTransferDialog"
      @update:open="showTransferDialog = $event"
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {{
              t('admin.organizations.members.transferDialog.title')
            }}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {{
              t('admin.organizations.members.transferDialog.description', {
                name: selectedMember?.user.username,
              })
            }}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button
            variant="outline"
            :disabled="isUpdating"
            @click="showTransferDialog = false"
          >
            {{ t('common.actions.cancel') }}
          </Button>
          <Button
            variant="destructive"
            :disabled="isUpdating"
            @click="handleTransferOwnership"
          >
            <Crown class="mr-2 h-4 w-4" />
            {{ t('admin.organizations.members.transferDialog.confirm') }}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </Card>
</template>
