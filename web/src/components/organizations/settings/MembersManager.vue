<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import type { ColumnDef } from '@tanstack/vue-table';
import {
  FlexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getFilteredRowModel,
  useVueTable,
} from '@tanstack/vue-table';
import { MoreHorizontal, UserMinus } from 'lucide-vue-next';
import type { MemberResponseDto, OrganizationRole } from '@/types';

const { t } = useI18n();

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
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const props = defineProps<{
  members: MemberResponseDto[];
  currentUserId: string | null;
  currentUserRole: OrganizationRole | null;
  isLoading?: boolean;
}>();

const emit = defineEmits<{
  updateRole: [memberId: string, role: OrganizationRole];
  removeMember: [memberId: string];
}>();

const globalFilter = ref('');
const showRemoveDialog = ref(false);
const memberToRemove = ref<MemberResponseDto | null>(null);

const roleLabels: Record<OrganizationRole, string> = {
  owner: t('organizations.settings.roles.owner'),
  admin: t('organizations.settings.roles.admin'),
  member: t('organizations.settings.roles.member'),
};

const roleBadgeVariants: Record<OrganizationRole, string> = {
  owner: 'border-amber-500/50 bg-amber-500/10 text-amber-600',
  admin: 'border-blue-500/50 bg-blue-500/10 text-blue-600',
  member: 'border-gray-500/50 bg-gray-500/10 text-gray-600',
};

function getUserInitials(user: MemberResponseDto['user']): string {
  return user.username?.[0]?.toUpperCase() ?? 'U';
}

function canManageRole(member: MemberResponseDto): boolean {
  if (props.currentUserRole !== 'owner') return false;
  if (member.userId === props.currentUserId) return false;
  if (member.role === 'owner') return false;
  return true;
}

function canRemoveMember(member: MemberResponseDto): boolean {
  if (props.currentUserRole !== 'owner' && props.currentUserRole !== 'admin') return false;
  if (member.userId === props.currentUserId) return false;
  if (member.role === 'owner') return false;
  if (props.currentUserRole === 'admin' && member.role === 'admin') return false;
  return true;
}

const columns: ColumnDef<MemberResponseDto>[] = [
  {
    accessorKey: 'user',
    header: () => t('organizations.settings.membersManager.name'),
  },
  {
    accessorFn: (row) => row.user.email,
    id: 'email',
    header: () => t('organizations.settings.membersManager.email'),
  },
  {
    accessorKey: 'role',
    header: () => t('organizations.settings.membersManager.role'),
  },
  {
    id: 'actions',
    header: () => t('organizations.settings.membersManager.actions'),
  },
];

const table = useVueTable({
  get data() {
    return props.members;
  },
  columns,
  getCoreRowModel: getCoreRowModel(),
  getPaginationRowModel: getPaginationRowModel(),
  getFilteredRowModel: getFilteredRowModel(),
  state: {
    get globalFilter() {
      return globalFilter.value;
    },
  },
  onGlobalFilterChange: (value) => {
    globalFilter.value = String(value);
  },
  globalFilterFn: (row, _columnId, filterValue) => {
    const member = row.original;
    const searchValue = String(filterValue).toLowerCase();
    return (
      member.user.username.toLowerCase().includes(searchValue) ||
      member.user.email.toLowerCase().includes(searchValue)
    );
  },
  initialState: {
    pagination: {
      pageSize: 10,
    },
  },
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
</script>

<template>
  <div class="space-y-4">
    <Input
      :model-value="globalFilter"
      :placeholder="t('organizations.settings.membersManager.searchPlaceholder')"
      class="max-w-sm"
      @update:model-value="(value) => (globalFilter = String(value))"
    />

    <div v-if="props.isLoading" class="space-y-3">
      <Skeleton class="h-12 w-full" />
      <Skeleton class="h-12 w-full" />
      <Skeleton class="h-12 w-full" />
    </div>

    <div v-else class="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow v-for="headerGroup in table.getHeaderGroups()" :key="headerGroup.id">
            <TableHead v-for="header in headerGroup.headers" :key="header.id">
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
              :class="{ 'bg-muted/50': row.original.userId === props.currentUserId }"
            >
              <TableCell>
                <div class="flex items-center gap-3">
                  <Avatar class="h-8 w-8">
                    <AvatarImage
                      v-if="row.original.user.avatar?.url"
                      :src="row.original.user.avatar.url"
                      alt="Avatar"
                    />
                    <AvatarFallback>{{ getUserInitials(row.original.user) }}</AvatarFallback>
                  </Avatar>
                  <div>
                    <div class="flex items-center gap-2">
                      <span class="font-medium">{{ row.original.user.username }}</span>
                      <Badge
                        v-if="row.original.userId === props.currentUserId"
                        variant="secondary"
                        class="border-green-500/50 bg-green-500/10 text-green-600"
                      >
                        {{ t('organizations.settings.membersManager.you') }}
                      </Badge>
                    </div>
                  </div>
                </div>
              </TableCell>

              <TableCell class="text-muted-foreground">
                {{ row.original.user.email }}
              </TableCell>

              <TableCell>
                <Badge variant="secondary" :class="roleBadgeVariants[row.original.role]">
                  {{ roleLabels[row.original.role] }}
                </Badge>
              </TableCell>

              <TableCell class="text-right">
                <DropdownMenu v-if="canManageRole(row.original) || canRemoveMember(row.original)">
                  <DropdownMenuTrigger as-child>
                    <Button variant="ghost" size="icon" class="h-8 w-8">
                      <MoreHorizontal class="h-4 w-4" />
                      <span class="sr-only">{{ t('common.openMenu') }}</span>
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
                          {{ t('organizations.settings.roles.admin') }}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          :disabled="row.original.role === 'member'"
                          @click="handleRoleChange(row.original, 'member')"
                        >
                          {{ t('organizations.settings.roles.member') }}
                        </DropdownMenuItem>
                      </DropdownMenuSubContent>
                    </DropdownMenuSub>
                    <DropdownMenuSeparator
                      v-if="canManageRole(row.original) && canRemoveMember(row.original)"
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
            <TableCell :colspan="4" class="text-muted-foreground h-24 text-center">
              {{ t('organizations.settings.membersManager.empty') }}
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>

    <div class="flex items-center justify-between px-2">
      <div class="text-muted-foreground flex items-center gap-2 text-sm">
        <span>{{ t('common.rowsPerPage') }}</span>
        <Select
          :model-value="String(table.getState().pagination.pageSize)"
          @update:model-value="(value) => table.setPageSize(Number(value))"
        >
          <SelectTrigger class="h-8 w-[70px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="5">5</SelectItem>
            <SelectItem value="10">10</SelectItem>
            <SelectItem value="20">20</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div class="flex items-center gap-2">
        <span class="text-muted-foreground text-sm">
          {{
            t('common.pageOf', {
              current: table.getState().pagination.pageIndex + 1,
              total: Math.max(table.getPageCount(), 1),
            })
          }}
        </span>
        <div class="flex gap-1">
          <Button
            variant="outline"
            size="sm"
            :disabled="!table.getCanPreviousPage()"
            @click="table.previousPage()"
          >
            {{ t('common.previous') }}
          </Button>
          <Button
            variant="outline"
            size="sm"
            :disabled="!table.getCanNextPage()"
            @click="table.nextPage()"
          >
            {{ t('common.next') }}
          </Button>
        </div>
      </div>
    </div>

    <AlertDialog v-model:open="showRemoveDialog">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{{
            t('organizations.settings.membersManager.removeConfirmTitle')
          }}</AlertDialogTitle>
          <AlertDialogDescription>
            {{
              t('organizations.settings.membersManager.removeConfirmDescription', {
                name: memberToRemove?.user.username,
              })
            }}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{{ t('common.cancel') }}</AlertDialogCancel>
          <AlertDialogAction
            class="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            @click="confirmRemove"
          >
            {{ t('organizations.settings.membersManager.removeMember') }}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
