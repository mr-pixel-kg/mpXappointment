<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { MoreHorizontal, ShieldCheck, UserMinus } from 'lucide-vue-next';
import type { AdminUserDetailResponseDto, MemberResponseDto, UserMembershipDto } from '@/types';
import { OrganizationRole } from '@/types';
import { membershipApi } from '@/api/memberships.api';
import { getApiErrorMessage } from '@/utils/error';
import { formatRelativeTime } from '@/utils/formatRelativeTime';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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

import UpdateMemberRoleDialog from '@/components/admin/organizations/UpdateMemberRoleDialog.vue';
import RemoveMemberDialog from '@/components/admin/organizations/RemoveMemberDialog.vue';

const props = defineProps<{
  memberships: AdminUserDetailResponseDto['memberships'];
  user: AdminUserDetailResponseDto | null;
}>();

const emit = defineEmits<{
  viewOrganization: [organizationId: string];
  membershipChanged: [];
}>();

const { t } = useI18n();

const selectedMember = ref<MemberResponseDto | null>(null);
const showUpdateRoleDialog = ref(false);
const showRemoveDialog = ref(false);
const isUpdating = ref(false);

function toMemberResponseDto(membership: UserMembershipDto): MemberResponseDto | null {
  if (!props.user) return null;
  return {
    id: membership.membershipId,
    organizationId: membership.organizationId,
    role: membership.role,
    createdAt: membership.joinedAt,
    updatedAt: membership.joinedAt,
    user: {
      id: props.user.id,
      username: props.user.username,
      email: props.user.email,
      firstName: props.user.firstName ?? undefined,
      lastName: props.user.lastName ?? undefined,
      role: props.user.role,
      language: '',
      theme: 'system',
      avatar: props.user.avatar,
      createdAt: props.user.createdAt,
      updatedAt: props.user.createdAt,
    },
  };
}

function openUpdateRoleDialog(membership: UserMembershipDto) {
  selectedMember.value = toMemberResponseDto(membership);
  showUpdateRoleDialog.value = true;
}

function openRemoveDialog(membership: UserMembershipDto) {
  selectedMember.value = toMemberResponseDto(membership);
  showRemoveDialog.value = true;
}

async function handleUpdateRole(newRole: string) {
  if (!selectedMember.value) return;

  isUpdating.value = true;
  try {
    await membershipApi.updateRole(selectedMember.value.organizationId, selectedMember.value.id, {
      role: newRole as OrganizationRole,
    });
    toast.success(t('organizations.settings.messages.roleUpdated'));
    showUpdateRoleDialog.value = false;
    emit('membershipChanged');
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
    await membershipApi.remove(selectedMember.value.organizationId, selectedMember.value.id);
    toast.success(t('organizations.settings.messages.memberRemoved'));
    showRemoveDialog.value = false;
    emit('membershipChanged');
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('organizations.settings.messages.memberRemoveError')));
  } finally {
    isUpdating.value = false;
  }
}
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ t('admin.users.memberships.title') }}</CardTitle>
      <CardDescription>{{ t('admin.users.memberships.description') }}</CardDescription>
    </CardHeader>
    <CardContent>
      <div
        v-if="memberships.length === 0"
        class="text-muted-foreground py-8 text-center text-sm"
      >
        {{ t('admin.users.memberships.noMemberships') }}
      </div>
      <div
        v-else
        class="rounded-md border"
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{{ t('admin.users.memberships.organization') }}</TableHead>
              <TableHead>{{ t('admin.labels.role') }}</TableHead>
              <TableHead>{{ t('admin.users.memberships.joined') }}</TableHead>
              <TableHead class="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow
              v-for="membership in memberships"
              :key="membership.organizationId"
              class="cursor-pointer"
              @click="emit('viewOrganization', membership.organizationId)"
            >
              <TableCell>
                <div>
                  <div class="font-medium">
                    {{ membership.organizationName }}
                  </div>
                  <div class="text-muted-foreground text-sm">
                    {{ membership.organizationSlug }}
                  </div>
                </div>
              </TableCell>
              <TableCell>
                <Badge variant="secondary">
                  {{ t(`roles.organization.${membership.role}`) }}
                </Badge>
              </TableCell>
              <TableCell class="text-muted-foreground">
                {{ formatRelativeTime(membership.joinedAt) }}
              </TableCell>
              <TableCell class="text-right">
                <div
                  v-if="membership.role !== OrganizationRole.OWNER"
                  @click.stop
                >
                  <DropdownMenu>
                    <DropdownMenuTrigger as-child>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                      >
                        <MoreHorizontal class="h-4 w-4" />
                        <span class="sr-only">{{ t('common.actions.openMenu') }}</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem @click="openUpdateRoleDialog(membership)">
                        <ShieldCheck class="mr-2 h-4 w-4" />
                        {{ t('admin.organizations.members.changeRole') }}
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        class="text-destructive"
                        @click="openRemoveDialog(membership)"
                      >
                        <UserMinus class="mr-2 h-4 w-4" />
                        {{ t('admin.organizations.members.removeMember') }}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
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
  </Card>
</template>
