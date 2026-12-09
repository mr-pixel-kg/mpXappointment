<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import type { ColumnDef } from '@tanstack/vue-table';
import { FlexRender, getCoreRowModel, useVueTable } from '@tanstack/vue-table';
import { MoreHorizontal, ShieldCheck, UserMinus, UserPlus } from 'lucide-vue-next';
import type { MemberResponseDto, OrganizationRole, PaginationMeta } from '@/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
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
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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
import PermissionButton from '@/components/PermissionButton.vue';
import ListPagination from '@/components/ListPagination.vue';

const { t } = useI18n();

const props = defineProps<{
  members: MemberResponseDto[];
  meta: PaginationMeta | null;
  currentUserId: string | null;
  currentUserRole: OrganizationRole | null;
  isLoading?: boolean;
  searchValue: string;
  canInvite: boolean;
}>();

const emit = defineEmits<{
  updateRole: [memberId: string, role: OrganizationRole];
  removeMember: [memberId: string];
  transferOwnership: [memberId: string];
  'update:searchValue': [value: string];
  pageChange: [page: number];
  pageSizeChange: [size: number];
  invite: [];
}>();

const showRemoveDialog = ref(false);
const memberToRemove = ref<MemberResponseDto | null>(null);

const showTransferDialog = ref(false);
const memberToTransfer = ref<MemberResponseDto | null>(null);

const roleLabels: Record<OrganizationRole, string> = {
  owner: t('roles.organization.owner'),
  admin: t('roles.organization.admin'),
  member: t('roles.organization.member'),
};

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

function canManageRole(member: MemberResponseDto): boolean {
  if (props.currentUserRole !== 'owner') return false;
  if (member.user.id === props.currentUserId) return false;
  return member.role !== 'owner';
}

function canRemoveMember(member: MemberResponseDto): boolean {
  if (props.currentUserRole !== 'owner' && props.currentUserRole !== 'admin') return false;
  if (member.user.id === props.currentUserId) return false;
  if (member.role === 'owner') return false;
  return !(props.currentUserRole === 'admin' && member.role === 'admin');
}

function canTransferOwnership(member: MemberResponseDto): boolean {
  if (props.currentUserRole !== 'owner') return false;
  if (member.user.id === props.currentUserId) return false;
  return member.role !== 'owner';
}

const columns: ColumnDef<MemberResponseDto>[] = [
  {
    id: 'name',
    accessorFn: (row) => getFullName(row.user),
    header: () => t('organizations.settings.membersManager.name'),
  },
  {
    accessorKey: 'role',
    header: () => t('organizations.settings.membersManager.role'),
  },
  {
    id: 'actions',
    header: '',
  },
];

const table = useVueTable({
  get data() {
    return props.members;
  },
  columns,
  getCoreRowModel: getCoreRowModel(),
  manualPagination: true,
  pageCount: props.meta?.totalPages ?? 0,
});

function handleRoleChange(member: MemberResponseDto, role: OrganizationRole) {
  emit('updateRole', member.id, role);
}

function handleRemoveClick(member: MemberResponseDto) {
  memberToRemove.value = member;
  showRemoveDialog.value = true;
}

function confirmRemove() {
  if (memberToRemove.value) {
    emit('removeMember', memberToRemove.value.id);
  }
  showRemoveDialog.value = false;
  memberToRemove.value = null;
}

function handleTransferClick(member: MemberResponseDto) {
  memberToTransfer.value = member;
  showTransferDialog.value = true;
}

function confirmTransfer() {
  if (memberToTransfer.value) {
    emit('transferOwnership', memberToTransfer.value.id);
  }
  showTransferDialog.value = false;
  memberToTransfer.value = null;
}
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between gap-4">
      <Input
        :model-value="props.searchValue"
        :placeholder="t('organizations.settings.membersManager.searchPlaceholder')"
        class="max-w-sm"
        @update:model-value="(value) => emit('update:searchValue', String(value))"
      />
      <PermissionButton
        :allowed="props.canInvite"
        @click="emit('invite')"
      >
        <UserPlus class="mr-2 h-4 w-4" />
        {{ t('organizations.settings.invitationsManager.invite') }}
      </PermissionButton>
    </div>

    <div
      v-if="props.isLoading"
      class="space-y-3"
    >
      <Skeleton class="h-12 w-full" />
      <Skeleton class="h-12 w-full" />
      <Skeleton class="h-12 w-full" />
    </div>

    <div
      v-else
      class="rounded-md border"
    >
      <Table>
        <TableHeader>
          <TableRow
            v-for="headerGroup in table.getHeaderGroups()"
            :key="headerGroup.id"
          >
            <TableHead
              v-for="header in headerGroup.headers"
              :key="header.id"
              :class="header.column.id === 'actions' ? 'w-12.5' : ''"
            >
              <FlexRender
                v-if="!header.isPlaceholder"
                :render="header.column.columnDef.header"
                :props="header.getContext()"
              />
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <template v-if="table.getRowModel().rows.length">
            <TableRow
              v-for="row in table.getRowModel().rows"
              :key="row.id"
            >
              <TableCell>
                <div class="flex items-center gap-3">
                  <Avatar class="h-8 w-8">
                    <AvatarImage
                      :src="row.original.user.avatar?.url ?? ''"
                      alt="Avatar"
                    />
                    <AvatarFallback>{{ getUserInitials(row.original.user) }}</AvatarFallback>
                  </Avatar>
                  <div class="min-w-0">
                    <div class="flex items-center gap-2">
                      <span class="truncate font-medium">{{ getFullName(row.original.user) }}</span>
                      <Badge
                        v-if="row.original.user.id === props.currentUserId"
                        variant="outline"
                      >
                        {{ t('organizations.settings.membersManager.you') }}
                      </Badge>
                    </div>
                    <div class="text-muted-foreground truncate text-sm">
                      {{ row.original.user.email }}
                    </div>
                  </div>
                </div>
              </TableCell>

              <TableCell class="text-muted-foreground">
                {{ roleLabels[row.original.role] }}
              </TableCell>

              <TableCell class="text-right">
                <DropdownMenu
                  v-if="
                    canManageRole(row.original) ||
                      canTransferOwnership(row.original) ||
                      canRemoveMember(row.original)
                  "
                >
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
                    <DropdownMenuSub v-if="canManageRole(row.original)">
                      <DropdownMenuSubTrigger>
                        {{ t('organizations.settings.membersManager.changeRole') }}
                      </DropdownMenuSubTrigger>
                      <DropdownMenuSubContent>
                        <DropdownMenuItem
                          :disabled="row.original.role === 'admin'"
                          @click="handleRoleChange(row.original, 'admin')"
                        >
                          {{ t('roles.organization.admin') }}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          :disabled="row.original.role === 'member'"
                          @click="handleRoleChange(row.original, 'member')"
                        >
                          {{ t('roles.organization.member') }}
                        </DropdownMenuItem>
                      </DropdownMenuSubContent>
                    </DropdownMenuSub>
                    <DropdownMenuItem
                      v-if="canTransferOwnership(row.original)"
                      @click="handleTransferClick(row.original)"
                    >
                      <ShieldCheck class="mr-2 h-4 w-4" />
                      {{ t('organizations.settings.membersManager.transferOwnership') }}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator
                      v-if="
                        (canManageRole(row.original) || canTransferOwnership(row.original)) &&
                          canRemoveMember(row.original)
                      "
                    />
                    <DropdownMenuItem
                      v-if="canRemoveMember(row.original)"
                      class="text-destructive focus:text-destructive"
                      @click="handleRemoveClick(row.original)"
                    >
                      <UserMinus class="mr-2 h-4 w-4" />
                      {{ t('organizations.settings.membersManager.removeMember') }}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          </template>
          <TableRow v-else>
            <TableCell
              :colspan="columns.length"
              class="text-muted-foreground h-24 text-center"
            >
              {{ t('organizations.settings.membersManager.empty') }}
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>

    <ListPagination
      :meta="props.meta"
      :page-sizes="[5, 10, 20]"
      :is-loading="props.isLoading"
      @page-change="(page) => emit('pageChange', page)"
      @page-size-change="(size) => emit('pageSizeChange', size)"
    />

    <AlertDialog v-model:open="showRemoveDialog">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {{
              t('organizations.settings.membersManager.removeConfirmTitle', {
                name: memberToRemove ? getFullName(memberToRemove.user) : '',
              })
            }}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {{ t('organizations.settings.membersManager.removeConfirmDescription') }}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{{ t('common.actions.cancel') }}</AlertDialogCancel>
          <AlertDialogAction
            class="bg-destructive hover:bg-destructive/90 text-white"
            @click="confirmRemove"
          >
            {{ t('organizations.settings.membersManager.removeMember') }}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>

    <AlertDialog v-model:open="showTransferDialog">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {{
              t('organizations.settings.membersManager.transferConfirmTitle', {
                name: memberToTransfer ? getFullName(memberToTransfer.user) : '',
              })
            }}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {{ t('organizations.settings.membersManager.transferConfirmDescription') }}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{{ t('common.actions.cancel') }}</AlertDialogCancel>
          <AlertDialogAction @click="confirmTransfer">
            {{ t('organizations.settings.membersManager.transferConfirm') }}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
