<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import type { ColumnDef } from '@tanstack/vue-table';
import { FlexRender, getCoreRowModel, useVueTable } from '@tanstack/vue-table';
import { MoreHorizontal, UserMinus, UserPlus } from 'lucide-vue-next';
import type { FormMemberResponseDto, FormRole, PaginationMeta } from '@/types';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const { t } = useI18n();

const props = defineProps<{
  members: FormMemberResponseDto[];
  meta: PaginationMeta | null;
  currentUserId: string | null;
  currentUserRole: FormRole | null;
  isLoading?: boolean;
  searchValue: string;
}>();

const emit = defineEmits<{
  updateRole: [memberId: string, role: FormRole];
  removeMember: [memberId: string];
  'update:searchValue': [value: string];
  pageChange: [page: number];
  pageSizeChange: [size: number];
  addMember: [];
}>();

const showRemoveDialog = ref(false);
const memberToRemove = ref<FormMemberResponseDto | null>(null);

const roleLabels: Record<FormRole, string> = {
  owner: t('roles.form.owner'),
  editor: t('roles.form.editor'),
  viewer: t('roles.form.viewer'),
};

const roleBadgeVariants: Record<FormRole, string> = {
  owner: 'border-amber-500/50 bg-amber-500/10 text-amber-600',
  editor: 'border-blue-500/50 bg-blue-500/10 text-blue-600',
  viewer: 'border-gray-500/50 bg-gray-500/10 text-gray-600',
};

function getUserInitials(user: FormMemberResponseDto['user']): string {
  if (user.firstName?.[0]) {
    return user.firstName[0].toUpperCase() + (user.lastName?.[0]?.toUpperCase() ?? '');
  }
  return user.username?.[0]?.toUpperCase() ?? 'U';
}

function getFullName(user: FormMemberResponseDto['user']): string {
  if (user.firstName || user.lastName) {
    return [user.firstName, user.lastName].filter(Boolean).join(' ');
  }
  return user.username;
}

function canManageRole(member: FormMemberResponseDto): boolean {
  if (props.currentUserRole !== 'owner') return false;
  if (member.user.id === props.currentUserId) return false;
  return member.role !== 'owner';
}

function canRemoveMember(member: FormMemberResponseDto): boolean {
  if (props.currentUserRole !== 'owner' && props.currentUserRole !== 'editor') return false;
  if (member.user.id === props.currentUserId) return false;
  if (member.role === 'owner') return false;
  return !(props.currentUserRole === 'editor' && member.role === 'editor');
}

const canAddMembers = computed(() => {
  return props.currentUserRole === 'owner' || props.currentUserRole === 'editor';
});

const columns: ColumnDef<FormMemberResponseDto>[] = [
  {
    id: 'name',
    accessorFn: (row) => getFullName(row.user),
    header: () => t('forms.settings.membersManager.name'),
  },
  {
    id: 'username',
    accessorFn: (row) => row.user.username,
    header: () => t('forms.settings.membersManager.username'),
  },
  {
    id: 'email',
    accessorFn: (row) => row.user.email,
    header: () => t('forms.settings.membersManager.email'),
  },
  {
    accessorKey: 'role',
    header: () => t('forms.settings.membersManager.role'),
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

const currentPage = computed(() => props.meta?.currentPage ?? 1);
const totalPages = computed(() => props.meta?.totalPages ?? 1);
const pageSize = computed(() => props.meta?.itemsPerPage ?? 10);
const canPreviousPage = computed(() => currentPage.value > 1);
const canNextPage = computed(() => currentPage.value < totalPages.value);

function handlePreviousPage() {
  if (canPreviousPage.value) {
    emit('pageChange', currentPage.value - 1);
  }
}

function handleNextPage() {
  if (canNextPage.value) {
    emit('pageChange', currentPage.value + 1);
  }
}

function handlePageSizeChange(
  value: string | number | bigint | boolean | Record<string, unknown> | null,
) {
  if (value != null) {
    emit('pageSizeChange', Number(value));
  }
}

function handleRoleChange(member: FormMemberResponseDto, role: FormRole) {
  emit('updateRole', member.id, role);
}

function handleRemoveClick(member: FormMemberResponseDto) {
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
    <div class="flex items-center justify-between gap-4">
      <Input
        :model-value="props.searchValue"
        :placeholder="t('forms.settings.membersManager.searchPlaceholder')"
        class="max-w-sm"
        @update:model-value="(value) => emit('update:searchValue', String(value))"
      />
      <Button
        v-if="canAddMembers"
        @click="emit('addMember')"
      >
        <UserPlus class="mr-2 h-4 w-4" />
        {{ t('forms.settings.membersManager.addMember') }}
      </Button>
    </div>

    <div
      v-if="props.isLoading"
      class="rounded-md border"
    >
      <div class="flex items-center gap-4 border-b px-4 py-3">
        <Skeleton class="h-4 w-24" />
        <Skeleton class="h-4 w-20" />
        <Skeleton class="h-4 w-28" />
        <Skeleton class="h-4 w-16" />
        <Skeleton class="ml-auto h-4 w-8" />
      </div>
      <div
        v-for="i in 5"
        :key="i"
        class="flex items-center gap-4 border-b px-4 py-3 last:border-b-0"
      >
        <Skeleton class="h-8 w-8 shrink-0 rounded-full" />
        <Skeleton class="h-4 w-24" />
        <Skeleton class="h-4 w-20" />
        <Skeleton class="h-4 w-32" />
        <Skeleton class="h-5 w-16 rounded-full" />
        <Skeleton class="ml-auto h-8 w-8" />
      </div>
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
              :class="{ 'bg-muted/50': row.original.user.id === props.currentUserId }"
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
                  <div>
                    <div class="flex items-center gap-2">
                      <span class="font-medium">{{ getFullName(row.original.user) }}</span>
                      <Badge
                        v-if="row.original.user.id === props.currentUserId"
                        variant="secondary"
                        class="border-green-500/50 bg-green-500/10 text-green-600"
                      >
                        {{ t('forms.settings.membersManager.you') }}
                      </Badge>
                    </div>
                  </div>
                </div>
              </TableCell>

              <TableCell class="text-muted-foreground">
                {{ row.original.user.username }}
              </TableCell>

              <TableCell class="text-muted-foreground">
                {{ row.original.user.email }}
              </TableCell>

              <TableCell>
                <Badge
                  variant="secondary"
                  :class="roleBadgeVariants[row.original.role]"
                >
                  {{ roleLabels[row.original.role] }}
                </Badge>
              </TableCell>

              <TableCell class="text-right">
                <DropdownMenu v-if="canManageRole(row.original) || canRemoveMember(row.original)">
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
                        {{ t('forms.settings.membersManager.changeRole') }}
                      </DropdownMenuSubTrigger>
                      <DropdownMenuSubContent>
                        <DropdownMenuItem
                          :disabled="row.original.role === 'editor'"
                          @click="handleRoleChange(row.original, 'editor')"
                        >
                          {{ t('roles.form.editor') }}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          :disabled="row.original.role === 'viewer'"
                          @click="handleRoleChange(row.original, 'viewer')"
                        >
                          {{ t('roles.form.viewer') }}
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
                      {{ t('forms.settings.membersManager.removeMember') }}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          </template>
          <TableRow v-else>
            <TableCell
              :colspan="5"
              class="text-muted-foreground h-24 text-center"
            >
              {{ t('forms.settings.membersManager.empty') }}
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>

    <div class="flex items-center justify-between px-2">
      <div class="text-muted-foreground flex items-center gap-2 text-sm">
        <span>{{ t('common.labels.rowsPerPage') }}</span>
        <Select
          :model-value="String(pageSize)"
          @update:model-value="handlePageSizeChange"
        >
          <SelectTrigger class="h-8 w-17.5">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="5">
              5
            </SelectItem>
            <SelectItem value="10">
              10
            </SelectItem>
            <SelectItem value="20">
              20
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div class="flex items-center gap-2">
        <span class="text-muted-foreground text-sm">
          {{
            t('common.labels.pageOf', {
              current: currentPage,
              total: Math.max(totalPages, 1),
            })
          }}
        </span>
        <div class="flex gap-1">
          <Button
            variant="outline"
            size="sm"
            :disabled="!canPreviousPage || props.isLoading"
            @click="handlePreviousPage"
          >
            {{ t('common.actions.previous') }}
          </Button>
          <Button
            variant="outline"
            size="sm"
            :disabled="!canNextPage || props.isLoading"
            @click="handleNextPage"
          >
            {{ t('common.actions.next') }}
          </Button>
        </div>
      </div>
    </div>

    <AlertDialog v-model:open="showRemoveDialog">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {{ t('forms.settings.membersManager.removeConfirmTitle') }}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {{
              t('forms.settings.membersManager.removeConfirmDescription', {
                name: memberToRemove?.user.username,
              })
            }}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{{ t('common.actions.cancel') }}</AlertDialogCancel>
          <AlertDialogAction
            class="bg-destructive hover:bg-destructive/90 text-white"
            @click="confirmRemove"
          >
            {{ t('forms.settings.membersManager.removeMember') }}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
