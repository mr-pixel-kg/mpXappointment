<script setup lang="ts">
import { ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { ColumnDef } from '@tanstack/vue-table';
import { FlexRender, getCoreRowModel, useVueTable } from '@tanstack/vue-table';
import { MoreHorizontal, XCircle, KeyRound, Lock, Trash2 } from 'lucide-vue-next';
import type { ApiKeyResponseDto, ApiKeyStatus, PaginationMeta } from '@/types';
import { scopeLabelKey } from '@/constants/api-key-scopes';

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
  apiKeys: ApiKeyResponseDto[];
  meta: PaginationMeta | null;
  isLoading?: boolean;
  searchValue: string;
  canManage?: boolean;
  apiKeysEnabled?: boolean;
}>();

const emit = defineEmits<{
  create: [];
  revoke: [keyId: string];
  delete: [keyId: string];
  'update:searchValue': [value: string];
  pageChange: [page: number];
  pageSizeChange: [size: number];
}>();

const showRevokeDialog = ref(false);
const keyToRevoke = ref<ApiKeyResponseDto | null>(null);
const showDeleteDialog = ref(false);
const keyToDelete = ref<ApiKeyResponseDto | null>(null);

const statusLabels: Record<ApiKeyStatus, string> = {
  active: t('organizations.settings.apiKeysManager.statusActive'),
  revoked: t('organizations.settings.apiKeysManager.statusRevoked'),
  expired: t('organizations.settings.apiKeysManager.statusExpired'),
};

const statusBadgeVariants: Record<ApiKeyStatus, string> = {
  active: 'border-green-500/50 bg-green-500/10 text-green-600',
  revoked: 'border-red-500/50 bg-red-500/10 text-red-600',
  expired: 'border-gray-500/50 bg-gray-500/10 text-gray-600',
};

function scopeLabel(permission: string): string {
  const labelKey = scopeLabelKey(permission);
  return labelKey ? t(labelKey) : permission;
}

function formatDate(dateString: string | null): string {
  if (!dateString) return t('organizations.settings.apiKeysManager.never');
  return new Date(dateString).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

const columns: ColumnDef<ApiKeyResponseDto>[] = [
  {
    accessorKey: 'name',
    header: () => t('organizations.settings.apiKeysManager.name'),
  },
  {
    accessorKey: 'scopes',
    header: () => t('organizations.settings.apiKeysManager.scopes'),
  },
  {
    accessorKey: 'last4',
    header: () => t('organizations.settings.apiKeysManager.key'),
  },
  {
    accessorKey: 'status',
    header: () => t('organizations.settings.apiKeysManager.status'),
  },
  {
    accessorKey: 'lastUsedAt',
    header: () => t('organizations.settings.apiKeysManager.lastUsed'),
  },
  {
    accessorKey: 'expiresAt',
    header: () => t('organizations.settings.apiKeysManager.expires'),
  },
  {
    id: 'actions',
    header: '',
  },
];

const table = useVueTable({
  get data() {
    return props.apiKeys;
  },
  columns,
  getCoreRowModel: getCoreRowModel(),
  manualPagination: true,
  pageCount: props.meta?.totalPages ?? 0,
});

const currentPage = computed(() => props.meta?.currentPage ?? 1);
const totalPages = computed(() => props.meta?.totalPages ?? 1);
const pageSize = computed(() => props.meta?.itemsPerPage ?? 10);
const totalItems = computed(() => props.meta?.totalItems ?? 0);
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

function canRevoke(apiKey: ApiKeyResponseDto): boolean {
  return apiKey.status !== 'revoked' && props.canManage !== false;
}

function canDelete(apiKey: ApiKeyResponseDto): boolean {
  return apiKey.status === 'revoked' && props.canManage !== false;
}

function showActions(apiKey: ApiKeyResponseDto): boolean {
  return canRevoke(apiKey) || canDelete(apiKey);
}

function handleRevokeClick(apiKey: ApiKeyResponseDto) {
  keyToRevoke.value = apiKey;
  showRevokeDialog.value = true;
}

function confirmRevoke() {
  if (keyToRevoke.value) {
    emit('revoke', keyToRevoke.value.id);
  }
  showRevokeDialog.value = false;
  keyToRevoke.value = null;
}

function handleDeleteClick(apiKey: ApiKeyResponseDto) {
  keyToDelete.value = apiKey;
  showDeleteDialog.value = true;
}

function confirmDelete() {
  if (keyToDelete.value) {
    emit('delete', keyToDelete.value.id);
  }
  showDeleteDialog.value = false;
  keyToDelete.value = null;
}
</script>

<template>
  <div class="space-y-4">
    <div
      v-if="props.apiKeysEnabled === false"
      class="flex flex-col items-center justify-center gap-3 rounded-md border border-dashed py-12 text-center"
    >
      <Lock class="text-muted-foreground h-8 w-8" />
      <div>
        <p class="font-medium">
          {{ t('organizations.settings.apiKeysManager.notEnabledTitle') }}
        </p>
        <p class="text-muted-foreground mt-1 text-sm">
          {{ t('organizations.settings.apiKeysManager.notEnabledDescription') }}
        </p>
      </div>
    </div>

    <template v-else>
      <div class="flex items-center justify-between gap-4">
        <Input
          :model-value="props.searchValue"
          :placeholder="t('organizations.settings.apiKeysManager.searchPlaceholder')"
          class="max-w-sm"
          @update:model-value="(value) => emit('update:searchValue', String(value))"
        />
        <Tooltip v-if="props.canManage === false">
          <TooltipTrigger as-child>
            <span>
              <Button disabled>
                <KeyRound class="h-4 w-4" />
                {{ t('organizations.settings.apiKeysManager.create') }}
              </Button>
            </span>
          </TooltipTrigger>
          <TooltipContent>{{ t('permissions.readOnly.tooltip') }}</TooltipContent>
        </Tooltip>
        <Button
          v-else
          @click="emit('create')"
        >
          <KeyRound class="h-4 w-4" />
          {{ t('organizations.settings.apiKeysManager.create') }}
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
                  {{ row.original.name }}
                </TableCell>

                <TableCell>
                  <div class="flex flex-wrap gap-1">
                    <Badge
                      v-for="scope in row.original.scopes"
                      :key="scope"
                      variant="secondary"
                    >
                      {{ scopeLabel(scope) }}
                    </Badge>
                  </div>
                </TableCell>

                <TableCell class="text-muted-foreground font-mono text-xs">
                  {{ `••••${row.original.last4}` }}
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
                  {{ formatDate(row.original.lastUsedAt) }}
                </TableCell>

                <TableCell class="text-muted-foreground">
                  {{ formatDate(row.original.expiresAt) }}
                </TableCell>

                <TableCell class="text-right">
                  <DropdownMenu v-if="showActions(row.original)">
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
                        v-if="canRevoke(row.original)"
                        class="text-destructive focus:text-destructive"
                        @click="handleRevokeClick(row.original)"
                      >
                        <XCircle class="mr-2 h-4 w-4" />
                        {{ t('organizations.settings.apiKeysManager.revoke') }}
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        v-if="canDelete(row.original)"
                        class="text-destructive focus:text-destructive"
                        @click="handleDeleteClick(row.original)"
                      >
                        <Trash2 class="mr-2 h-4 w-4" />
                        {{ t('organizations.settings.apiKeysManager.delete') }}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            </template>
            <TableRow v-else>
              <TableCell
                :colspan="7"
                class="text-muted-foreground h-24 text-center"
              >
                {{ t('organizations.settings.apiKeysManager.empty') }}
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
            {{ t('organizations.settings.apiKeysManager.totalCount', { count: totalItems }) }}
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
    </template>

    <AlertDialog v-model:open="showRevokeDialog">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {{ t('organizations.settings.apiKeysManager.revokeConfirmTitle') }}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {{
              t('organizations.settings.apiKeysManager.revokeConfirmDescription', {
                name: keyToRevoke?.name,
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
            {{ t('organizations.settings.apiKeysManager.revoke') }}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>

    <AlertDialog v-model:open="showDeleteDialog">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {{ t('organizations.settings.apiKeysManager.deleteConfirmTitle') }}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {{
              t('organizations.settings.apiKeysManager.deleteConfirmDescription', {
                name: keyToDelete?.name,
              })
            }}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{{ t('common.actions.cancel') }}</AlertDialogCancel>
          <AlertDialogAction
            class="bg-destructive hover:bg-destructive/90 text-white"
            @click="confirmDelete"
          >
            {{ t('organizations.settings.apiKeysManager.delete') }}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
