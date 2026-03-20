<script setup lang="ts">
import { ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { ColumnDef } from '@tanstack/vue-table';
import { FlexRender, getCoreRowModel, useVueTable } from '@tanstack/vue-table';
import { Monitor, Smartphone, Tablet, MoreHorizontal, Eye, LogOut } from 'lucide-vue-next';
import type { Session, PaginationMeta } from '@/types';
import { formatRelativeTime } from '@/utils/formatRelativeTime';

const { t } = useI18n();

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const props = defineProps<{
  sessions: Session[];
  meta: PaginationMeta | null;
  isLoading?: boolean;
  searchValue: string;
}>();

const emit = defineEmits<{
  terminateSession: [sessionId: string];
  terminateAllOtherSessions: [];
  'update:searchValue': [value: string];
  pageChange: [page: number];
  pageSizeChange: [size: number];
}>();

const selectedSession = ref<Session | null>(null);
const showDetailsDialog = ref(false);
const showTerminateDialog = ref(false);
const showTerminateAllDialog = ref(false);
const sessionToTerminate = ref<Session | null>(null);

const deviceIcons: Record<string, typeof Monitor> = {
  Desktop: Monitor,
  Mobile: Smartphone,
  Tablet: Tablet,
  Unknown: Monitor,
};

const columns: ColumnDef<Session>[] = [
  {
    accessorKey: 'deviceType',
    header: 'Device',
  },
  {
    accessorKey: 'ipAddress',
    header: 'IP Address',
  },
  {
    accessorKey: 'updatedAt',
    header: 'Last Active',
  },
  {
    id: 'actions',
    header: '',
  },
];

const table = useVueTable({
  get data() {
    return props.sessions;
  },
  columns,
  getCoreRowModel: getCoreRowModel(),
  manualPagination: true,
  pageCount: props.meta?.totalPages ?? 0,
});

const currentPage = computed(() => props.meta?.currentPage ?? 1);
const totalPages = computed(() => props.meta?.totalPages ?? 1);
const pageSize = computed(() => props.meta?.itemsPerPage ?? 5);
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

function handleViewDetails(session: Session) {
  selectedSession.value = session;
  showDetailsDialog.value = true;
}

function handleTerminateClick(session: Session) {
  sessionToTerminate.value = session;
  showTerminateDialog.value = true;
}

function confirmTerminate() {
  if (sessionToTerminate.value) {
    emit('terminateSession', sessionToTerminate.value.id);
  }
  showTerminateDialog.value = false;
  sessionToTerminate.value = null;
}

function handleTerminateAllClick() {
  showTerminateAllDialog.value = true;
}

function confirmTerminateAll() {
  emit('terminateAllOtherSessions');
  showTerminateAllDialog.value = false;
}

const otherSessionsCount = computed(() => props.sessions.filter((s) => !s.isCurrent).length);
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <Input
        :model-value="props.searchValue"
        :placeholder="t('settings.sessions.searchPlaceholder')"
        class="max-w-sm"
        @update:model-value="(value) => emit('update:searchValue', String(value))"
      />
      <Button
        v-if="otherSessionsCount > 0"
        variant="destructive"
        :disabled="props.isLoading"
        @click="handleTerminateAllClick"
      >
        <LogOut class="mr-2 h-4 w-4" />
        {{ t('settings.sessions.terminateAll') }}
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
              :class="{ 'bg-muted/50': row.original.isCurrent }"
            >
              <TableCell>
                <div class="flex items-center gap-3">
                  <component
                    :is="deviceIcons[row.original.deviceType]"
                    class="text-muted-foreground h-5 w-5"
                  />
                  <div>
                    <div class="flex items-center gap-2">
                      <span class="font-medium">
                        {{ row.original.browser ?? 'Unknown' }}
                        {{ row.original.browserVersion ?? '' }}
                      </span>
                      <Badge
                        v-if="row.original.isCurrent"
                        variant="secondary"
                        class="border-green-500/50 bg-green-500/10 text-green-600"
                      >
                        {{ t('settings.sessions.current') }}
                      </Badge>
                    </div>
                    <span class="text-muted-foreground text-sm">
                      {{ row.original.os ?? 'Unknown' }}
                      {{ row.original.osVersion ?? '' }}
                    </span>
                  </div>
                </div>
              </TableCell>

              <TableCell class="font-mono text-sm">
                {{ row.original.ipAddress ?? 'Unknown' }}
              </TableCell>

              <TableCell>
                {{ formatRelativeTime(row.original.updatedAt) }}
              </TableCell>

              <TableCell class="text-right">
                <DropdownMenu>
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
                    <DropdownMenuItem @click="handleViewDetails(row.original)">
                      <Eye class="mr-2 h-4 w-4" />
                      {{ t('settings.sessions.viewDetails') }}
                    </DropdownMenuItem>
                    <template v-if="!row.original.isCurrent">
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        class="text-destructive focus:text-destructive"
                        @click="handleTerminateClick(row.original)"
                      >
                        <LogOut class="mr-2 h-4 w-4" />
                        {{ t('settings.sessions.terminateSession') }}
                      </DropdownMenuItem>
                    </template>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          </template>
          <TableRow v-else>
            <TableCell
              :colspan="4"
              class="text-muted-foreground h-24 text-center"
            >
              {{ t('settings.sessions.empty') }}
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

    <Dialog v-model:open="showDetailsDialog">
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{{ t('settings.sessions.detailsTitle') }}</DialogTitle>
          <DialogDescription>{{ t('settings.sessions.detailsDescription') }}</DialogDescription>
        </DialogHeader>
        <div
          v-if="selectedSession"
          class="space-y-4"
        >
          <div class="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span class="text-muted-foreground">{{ t('settings.sessions.deviceType') }}</span>
              <p class="font-medium">
                {{ selectedSession.deviceType }}
              </p>
            </div>
            <div>
              <span class="text-muted-foreground">{{ t('settings.sessions.browser') }}</span>
              <p class="font-medium">
                {{ selectedSession.browser ?? 'Unknown' }}
                {{ selectedSession.browserVersion ?? '' }}
              </p>
            </div>
            <div>
              <span class="text-muted-foreground">{{ t('settings.sessions.os') }}</span>
              <p class="font-medium">
                {{ selectedSession.os ?? 'Unknown' }}
                {{ selectedSession.osVersion ?? '' }}
              </p>
            </div>
            <div>
              <span class="text-muted-foreground">{{ t('settings.sessions.ipAddress') }}</span>
              <p class="font-mono font-medium">
                {{ selectedSession.ipAddress ?? 'Unknown' }}
              </p>
            </div>
            <div>
              <span class="text-muted-foreground">{{ t('settings.sessions.created') }}</span>
              <p class="font-medium">
                {{ formatRelativeTime(selectedSession.createdAt) }}
              </p>
            </div>
            <div>
              <span class="text-muted-foreground">{{ t('settings.sessions.lastActive') }}</span>
              <p class="font-medium">
                {{ formatRelativeTime(selectedSession.updatedAt) }}
              </p>
            </div>
          </div>
          <Badge
            v-if="selectedSession.isCurrent"
            variant="secondary"
            class="border-green-500/50 bg-green-500/10 text-green-600"
          >
            {{ t('settings.sessions.currentSession') }}
          </Badge>
        </div>
      </DialogContent>
    </Dialog>

    <AlertDialog v-model:open="showTerminateDialog">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{{ t('settings.sessions.terminateConfirmTitle') }}</AlertDialogTitle>
          <AlertDialogDescription>
            {{
              t('settings.sessions.terminateConfirmDescription', {
                browser: sessionToTerminate?.browser,
                os: sessionToTerminate?.os,
              })
            }}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{{ t('common.actions.cancel') }}</AlertDialogCancel>
          <AlertDialogAction
            class="bg-destructive hover:bg-destructive/90 text-white"
            @click="confirmTerminate"
          >
            {{ t('common.actions.terminate') }}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>

    <AlertDialog v-model:open="showTerminateAllDialog">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{{ t('settings.sessions.terminateAllConfirmTitle') }}</AlertDialogTitle>
          <AlertDialogDescription>
            {{
              t('settings.sessions.terminateAllConfirmDescription', { count: otherSessionsCount })
            }}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{{ t('common.actions.cancel') }}</AlertDialogCancel>
          <AlertDialogAction
            class="bg-destructive hover:bg-destructive/90 text-white"
            @click="confirmTerminateAll"
          >
            {{ t('common.actions.terminateAll') }}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
