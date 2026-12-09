<script setup lang="ts">
import { ref } from 'vue';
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
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import PermissionButton from '@/components/PermissionButton.vue';
import ListPagination from '@/components/ListPagination.vue';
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
    <Empty v-if="props.apiKeysEnabled === false">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Lock />
        </EmptyMedia>
        <EmptyTitle>{{ t('organizations.settings.apiKeysManager.notEnabledTitle') }}</EmptyTitle>
        <EmptyDescription>
          {{ t('organizations.settings.apiKeysManager.notEnabledDescription') }}
        </EmptyDescription>
      </EmptyHeader>
    </Empty>

    <template v-else>
      <div class="flex items-center justify-between gap-4">
        <Input
          :model-value="props.searchValue"
          :placeholder="t('organizations.settings.apiKeysManager.searchPlaceholder')"
          class="max-w-sm"
          @update:model-value="(value) => emit('update:searchValue', String(value))"
        />
        <PermissionButton
          :allowed="props.canManage !== false"
          @click="emit('create')"
        >
          <KeyRound class="h-4 w-4" />
          {{ t('organizations.settings.apiKeysManager.create') }}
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
                  <div class="flex items-center gap-2">
                    <span class="font-medium">{{ row.original.name }}</span>
                    <Badge
                      v-if="row.original.status !== 'active'"
                      variant="outline"
                    >
                      {{ statusLabels[row.original.status] }}
                    </Badge>
                  </div>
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
                :colspan="columns.length"
                class="text-muted-foreground h-24 text-center"
              >
                {{ t('organizations.settings.apiKeysManager.empty') }}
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
    </template>

    <AlertDialog v-model:open="showRevokeDialog">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {{
              t('organizations.settings.apiKeysManager.revokeConfirmTitle', {
                name: keyToRevoke?.name ?? '',
              })
            }}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {{ t('organizations.settings.apiKeysManager.revokeConfirmDescription') }}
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
            {{
              t('organizations.settings.apiKeysManager.deleteConfirmTitle', {
                name: keyToDelete?.name ?? '',
              })
            }}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {{ t('common.cannotBeUndone') }}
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
