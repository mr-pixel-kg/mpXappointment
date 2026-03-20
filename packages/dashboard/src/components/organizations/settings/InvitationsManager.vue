<script setup lang="ts">
import { ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { ColumnDef } from '@tanstack/vue-table';
import { FlexRender, getCoreRowModel, useVueTable } from '@tanstack/vue-table';
import { MoreHorizontal, XCircle, UserPlus, Copy, Link } from 'lucide-vue-next';
import type { InvitationResponseDto, OrganizationRole, PaginationMeta } from '@/types';
import { InvitationStatus } from '@/types';

const { t } = useI18n();

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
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
  invitations: InvitationResponseDto[];
  meta: PaginationMeta | null;
  isLoading?: boolean;
  searchValue: string;
  canManage?: boolean;
  canShare?: boolean;
}>();

const emit = defineEmits<{
  invite: [];
  revoke: [invitationId: string];
  copyCode: [invitationId: string];
  copyLink: [invitationId: string];
  'update:searchValue': [value: string];
  pageChange: [page: number];
  pageSizeChange: [size: number];
}>();

const showRevokeDialog = ref(false);
const invitationToRevoke = ref<InvitationResponseDto | null>(null);

const roleLabels: Record<OrganizationRole, string> = {
  owner: t('roles.organization.owner'),
  admin: t('roles.organization.admin'),
  member: t('roles.organization.member'),
};

const roleBadgeVariants: Record<OrganizationRole, string> = {
  owner: 'border-amber-500/50 bg-amber-500/10 text-amber-600',
  admin: 'border-blue-500/50 bg-blue-500/10 text-blue-600',
  member: 'border-gray-500/50 bg-gray-500/10 text-gray-600',
};

const statusLabels: Record<string, string> = {
  pending: t('organizations.settings.invitationsManager.statusPending'),
  accepted: t('organizations.settings.invitationsManager.statusAccepted'),
  expired: t('organizations.settings.invitationsManager.statusExpired'),
  revoked: t('organizations.settings.invitationsManager.statusRevoked'),
};

const statusBadgeVariants: Record<string, string> = {
  pending: 'border-yellow-500/50 bg-yellow-500/10 text-yellow-600',
  accepted: 'border-green-500/50 bg-green-500/10 text-green-600',
  expired: 'border-gray-500/50 bg-gray-500/10 text-gray-600',
  revoked: 'border-red-500/50 bg-red-500/10 text-red-600',
};

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

const columns: ColumnDef<InvitationResponseDto>[] = [
  {
    accessorKey: 'email',
    header: () => t('organizations.settings.invitationsManager.email'),
  },
  {
    accessorKey: 'role',
    header: () => t('organizations.settings.invitationsManager.role'),
  },
  {
    accessorKey: 'status',
    header: () => t('organizations.settings.invitationsManager.status'),
  },
  {
    accessorKey: 'expiresAt',
    header: () => t('organizations.settings.invitationsManager.expiresAt'),
  },
  {
    id: 'actions',
    header: '',
  },
];

const table = useVueTable({
  get data() {
    return props.invitations;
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

function canRevoke(invitation: InvitationResponseDto): boolean {
  return invitation.status === InvitationStatus.PENDING && props.canManage !== false;
}

function canShareInvitation(invitation: InvitationResponseDto): boolean {
  return invitation.status === InvitationStatus.PENDING && props.canShare === true;
}

function showDropdown(invitation: InvitationResponseDto): boolean {
  return canRevoke(invitation) || canShareInvitation(invitation);
}

function handleRevokeClick(invitation: InvitationResponseDto) {
  invitationToRevoke.value = invitation;
  showRevokeDialog.value = true;
}

function confirmRevoke() {
  if (invitationToRevoke.value) {
    emit('revoke', invitationToRevoke.value.id);
  }
  showRevokeDialog.value = false;
  invitationToRevoke.value = null;
}

const totalItems = computed(() => props.meta?.totalItems ?? 0);
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between gap-4">
      <Input
        :model-value="props.searchValue"
        :placeholder="t('organizations.settings.invitationsManager.searchPlaceholder')"
        class="max-w-sm"
        @update:model-value="(value) => emit('update:searchValue', String(value))"
      />
      <Tooltip v-if="props.canManage === false">
        <TooltipTrigger as-child>
          <span>
            <Button disabled>
              <UserPlus class="h-4 w-4" />
              {{ t('organizations.settings.invitationsManager.invite') }}
            </Button>
          </span>
        </TooltipTrigger>
        <TooltipContent>{{ t('permissions.readOnly.tooltip') }}</TooltipContent>
      </Tooltip>
      <Button
        v-else
        @click="emit('invite')"
      >
        <UserPlus class="h-4 w-4" />
        {{ t('organizations.settings.invitationsManager.invite') }}
      </Button>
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
              <TableCell class="font-medium">
                {{ row.original.email }}
              </TableCell>

              <TableCell>
                <Badge
                  variant="secondary"
                  :class="roleBadgeVariants[row.original.role]"
                >
                  {{ roleLabels[row.original.role] }}
                </Badge>
              </TableCell>

              <TableCell>
                <Badge
                  variant="secondary"
                  :class="statusBadgeVariants[row.original.status]"
                >
                  {{ statusLabels[row.original.status] }}
                </Badge>
              </TableCell>

              <TableCell class="text-muted-foreground">
                {{ formatDate(row.original.expiresAt) }}
              </TableCell>

              <TableCell class="text-right">
                <DropdownMenu v-if="showDropdown(row.original)">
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
                      v-if="canShareInvitation(row.original)"
                      @click="emit('copyCode', row.original.id)"
                    >
                      <Copy class="mr-2 h-4 w-4" />
                      {{ t('organizations.settings.invitationsManager.copyCode') }}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      v-if="canShareInvitation(row.original)"
                      @click="emit('copyLink', row.original.id)"
                    >
                      <Link class="mr-2 h-4 w-4" />
                      {{ t('organizations.settings.invitationsManager.copyLink') }}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      v-if="canRevoke(row.original)"
                      class="text-destructive focus:text-destructive"
                      @click="handleRevokeClick(row.original)"
                    >
                      <XCircle class="mr-2 h-4 w-4" />
                      {{ t('organizations.settings.invitationsManager.revoke') }}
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
              {{ t('organizations.settings.invitationsManager.empty') }}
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
      <div class="flex items-center gap-4">
        <span
          v-if="totalItems > 0"
          class="text-muted-foreground text-sm"
        >
          {{ t('organizations.settings.invitationsManager.pendingCount', { count: totalItems }) }}
        </span>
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
    </div>

    <AlertDialog v-model:open="showRevokeDialog">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {{ t('organizations.settings.invitationsManager.revokeConfirmTitle') }}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {{
              t('organizations.settings.invitationsManager.revokeConfirmDescription', {
                email: invitationToRevoke?.email,
              })
            }}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{{ t('common.actions.cancel') }}</AlertDialogCancel>
          <AlertDialogAction
            class="bg-destructive hover:bg-destructive/90 text-white"
            @click="confirmRevoke"
          >
            {{ t('organizations.settings.invitationsManager.revoke') }}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
