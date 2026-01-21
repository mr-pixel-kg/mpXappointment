<script setup lang="ts">
import { ref, computed, onMounted, watch, type Ref } from 'vue';
import { useI18n } from 'vue-i18n';
import type { DateRange } from 'reka-ui';
import {
  MoreHorizontal,
  Eye,
  ChevronUp,
  ChevronDown,
  Download,
  Check,
  X,
  CalendarIcon,
} from 'lucide-vue-next';
import type { AuditLogsQueryDto, AuditLogResponseDto } from '@/types';
import { AuditLogSortField, ActorType, AuditStatus } from '@/types';
import { formatRelativeTime } from '@/utils/formatRelativeTime';
import { useAdminAudit } from '@/composables/useAdminAudit';

import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { RangeCalendar } from '@/components/ui/range-calendar';
import UserSearchFilter from './UserSearchFilter.vue';
import OrganizationSearchFilter from './OrganizationSearchFilter.vue';
import type { SelectedUser } from './UserSearchFilter.vue';
import type { SelectedOrganization } from '@/components/admin';

const emit = defineEmits<{
  rowClick: [log: AuditLogResponseDto];
}>();

const { t } = useI18n();

const {
  auditLogs,
  auditLogsMeta,
  auditLogsQuery,
  auditLogsLoading,
  eventTypes,
  isExporting,
  fetchAuditLogs,
  fetchEventTypes,
  setAuditLogsPage,
  setAuditLogsPageSize,
  setAuditLogsFilter,
  setAuditLogsSort,
  clearAuditLogsDateRange,
  exportAuditLogs,
} = useAdminAudit();

const statusFilter = ref<'all' | 'success' | 'failure'>('all');
const actorTypeFilter = ref<'all' | 'user' | 'system' | 'service'>('all');
const selectedEventTypes = ref<string[]>([]);
const dateRange = ref({
  start: undefined,
  end: undefined,
}) as Ref<DateRange>;
const selectedUser = ref<SelectedUser | null>(null);
const selectedOrganization = ref<SelectedOrganization | null>(null);

const currentPage = computed(() => auditLogsMeta.value?.currentPage ?? 1);
const totalPages = computed(() => auditLogsMeta.value?.totalPages ?? 1);
const pageSize = computed(() => auditLogsMeta.value?.itemsPerPage ?? 20);
const canPreviousPage = computed(() => currentPage.value > 1);
const canNextPage = computed(() => currentPage.value < totalPages.value);

const hasDateRange = computed(
  () => dateRange.value.start !== undefined || dateRange.value.end !== undefined,
);

const dateRangeLabel = computed(() => {
  if (!dateRange.value.start && !dateRange.value.end) {
    return t('admin.filters.pickDateRange');
  }
  const start = dateRange.value.start?.toString();
  const end = dateRange.value.end?.toString();
  if (start && end) {
    return `${start} - ${end}`;
  }
  if (start) {
    return `${t('admin.filters.from')} ${start}`;
  }
  return `${t('admin.filters.to')} ${end}`;
});

function handleSort(field: AuditLogsQueryDto['sortBy']) {
  setAuditLogsSort(field);
}

function handlePreviousPage() {
  if (canPreviousPage.value) {
    setAuditLogsPage(currentPage.value - 1);
  }
}

function handleNextPage() {
  if (canNextPage.value) {
    setAuditLogsPage(currentPage.value + 1);
  }
}

function handlePageSizeChange(
  value: string | number | bigint | boolean | Record<string, unknown> | null,
) {
  if (value != null) {
    setAuditLogsPageSize(Number(value));
  }
}

function handleRowClick(log: AuditLogResponseDto) {
  emit('rowClick', log);
}

function getSortIcon(field: AuditLogsQueryDto['sortBy']) {
  if (auditLogsQuery.value.sortBy !== field) return null;
  return auditLogsQuery.value.sortOrder === 'asc' ? ChevronUp : ChevronDown;
}

function getActorDisplay(log: {
  actor?: { username: string } | null;
  actorType: string;
  actorId?: string | null;
}): string {
  if (log.actor) {
    return log.actor.username;
  }
  if (log.actorType === ActorType.SYSTEM) {
    return t('admin.audit.actorSystem');
  }
  if (log.actorType === ActorType.SERVICE) {
    return t('admin.audit.actorService');
  }
  return log.actorId ?? t('admin.audit.actorUnknown');
}

function handleClearDateRange() {
  dateRange.value = { start: undefined, end: undefined };
  clearAuditLogsDateRange();
}

watch(
  [statusFilter, actorTypeFilter, selectedEventTypes],
  () => {
    const filters: Partial<AuditLogsQueryDto> = {};

    if (statusFilter.value !== 'all') {
      filters.status = statusFilter.value as
        | typeof AuditStatus.SUCCESS
        | typeof AuditStatus.FAILURE;
    } else {
      filters.status = undefined;
    }

    if (actorTypeFilter.value !== 'all') {
      filters.actorType = actorTypeFilter.value as
        | typeof ActorType.USER
        | typeof ActorType.SYSTEM
        | typeof ActorType.SERVICE;
    } else {
      filters.actorType = undefined;
    }

    if (selectedEventTypes.value.length > 0) {
      filters.eventTypes = selectedEventTypes.value.join(',');
    } else {
      filters.eventTypes = undefined;
    }

    setAuditLogsFilter(filters);
  },
  { deep: true },
);

watch(dateRange, (range) => {
  setAuditLogsFilter({
    from: range.start?.toString(),
    to: range.end?.toString(),
  });
});

watch(selectedUser, (user) => {
  setAuditLogsFilter({
    actorId: user?.id ?? undefined,
  });
});

watch(selectedOrganization, (org) => {
  setAuditLogsFilter({
    resourceId: org?.id ?? undefined,
    resourceType: org ? 'organization' : undefined,
  });
});

onMounted(() => {
  fetchAuditLogs();
  fetchEventTypes();
});
</script>

<template>
  <Card>
    <CardContent class="space-y-4 pt-6">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap gap-2">
          <UserSearchFilter v-model="selectedUser" />
          <OrganizationSearchFilter v-model="selectedOrganization" />
          <Popover>
            <PopoverTrigger as-child>
              <Button variant="outline" :class="hasDateRange ? 'border-primary' : ''">
                <CalendarIcon class="mr-2 h-4 w-4" />
                {{ dateRangeLabel }}
              </Button>
            </PopoverTrigger>
            <PopoverContent class="w-auto p-0" align="end">
              <div class="p-3">
                <div class="mb-2 flex items-center justify-between">
                  <span class="text-sm font-medium">{{ t('admin.filters.dateRange') }}</span>
                  <Button
                    v-if="hasDateRange"
                    variant="ghost"
                    size="sm"
                    class="h-6 px-2"
                    @click="handleClearDateRange"
                  >
                    <X class="mr-1 h-3 w-3" />
                    {{ t('common.actions.clear') }}
                  </Button>
                </div>
                <RangeCalendar v-model="dateRange" :number-of-months="2" />
              </div>
            </PopoverContent>
          </Popover>

          <Select v-model="statusFilter">
            <SelectTrigger class="h-8 w-auto min-w-30">
              <SelectValue :placeholder="t('admin.filters.allStatus')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('admin.filters.allStatus') }}</SelectItem>
              <SelectItem value="success">{{ t('admin.audit.statusSuccess') }}</SelectItem>
              <SelectItem value="failure">{{ t('admin.audit.statusFailure') }}</SelectItem>
            </SelectContent>
          </Select>

          <Select v-model="actorTypeFilter">
            <SelectTrigger class="h-8 w-auto min-w-30">
              <SelectValue :placeholder="t('admin.filters.allActors')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('admin.filters.allActors') }}</SelectItem>
              <SelectItem value="user">{{ t('admin.audit.actorUser') }}</SelectItem>
              <SelectItem value="system">{{ t('admin.audit.actorSystem') }}</SelectItem>
              <SelectItem value="service">{{ t('admin.audit.actorService') }}</SelectItem>
            </SelectContent>
          </Select>

          <Select v-if="eventTypes.length > 0" v-model="selectedEventTypes" multiple>
            <SelectTrigger class="h-8 w-auto min-w-35">
              <SelectValue :placeholder="t('admin.audit.eventTypes')" />
            </SelectTrigger>
            <SelectContent class="max-h-64">
              <SelectItem
                v-for="eventType in eventTypes"
                :key="eventType.value"
                :value="eventType.value"
              >
                {{ eventType.value }} ({{ eventType.count }})
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button variant="outline" size="sm" :disabled="isExporting">
              <Download class="mr-2 h-4 w-4" />
              {{ t('admin.audit.export') }}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem @click="exportAuditLogs('csv')">
              {{ t('admin.audit.exportCsv') }}
            </DropdownMenuItem>
            <DropdownMenuItem @click="exportAuditLogs('json')">
              {{ t('admin.audit.exportJson') }}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div v-if="auditLogsLoading" class="space-y-3">
        <Skeleton class="h-12 w-full" />
        <Skeleton class="h-12 w-full" />
        <Skeleton class="h-12 w-full" />
        <Skeleton class="h-12 w-full" />
        <Skeleton class="h-12 w-full" />
      </div>

      <div v-else class="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead
                class="cursor-pointer select-none"
                @click="handleSort(AuditLogSortField.EVENT_TYPE)"
              >
                <div class="flex items-center gap-1">
                  {{ t('admin.table.event') }}
                  <component
                    :is="getSortIcon(AuditLogSortField.EVENT_TYPE)"
                    v-if="getSortIcon(AuditLogSortField.EVENT_TYPE)"
                    class="h-4 w-4"
                  />
                </div>
              </TableHead>
              <TableHead>{{ t('admin.table.actor') }}</TableHead>
              <TableHead>{{ t('admin.table.resource') }}</TableHead>
              <TableHead>{{ t('admin.table.status') }}</TableHead>
              <TableHead
                class="cursor-pointer select-none"
                @click="handleSort(AuditLogSortField.CREATED_AT)"
              >
                <div class="flex items-center gap-1">
                  {{ t('admin.table.timestamp') }}
                  <component
                    :is="getSortIcon(AuditLogSortField.CREATED_AT)"
                    v-if="getSortIcon(AuditLogSortField.CREATED_AT)"
                    class="h-4 w-4"
                  />
                </div>
              </TableHead>
              <TableHead class="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="auditLogs.length">
              <TableRow
                v-for="log in auditLogs"
                :key="log.id"
                class="cursor-pointer"
                @click="handleRowClick(log)"
              >
                <TableCell>
                  <div class="font-medium">{{ log.eventType }}</div>
                </TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="font-medium">{{ getActorDisplay(log) }}</span>
                    <span class="text-muted-foreground text-xs">{{ log.actorType }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="font-medium">{{ log.resourceName ?? log.resourceId }}</span>
                    <span class="text-muted-foreground text-xs">{{ log.resourceType }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge
                    :variant="log.status === AuditStatus.SUCCESS ? 'secondary' : 'destructive'"
                    :class="
                      log.status === AuditStatus.SUCCESS
                        ? 'border-green-500/50 bg-green-500/10 text-green-600'
                        : ''
                    "
                  >
                    <Check v-if="log.status === AuditStatus.SUCCESS" class="mr-1 h-3 w-3" />
                    <X v-else class="mr-1 h-3 w-3" />
                    {{
                      log.status === AuditStatus.SUCCESS
                        ? t('admin.audit.statusSuccess')
                        : t('admin.audit.statusFailure')
                    }}
                  </Badge>
                </TableCell>
                <TableCell class="text-muted-foreground">
                  {{ formatRelativeTime(log.createdAt) }}
                </TableCell>
                <TableCell class="text-right" @click.stop>
                  <DropdownMenu>
                    <DropdownMenuTrigger as-child>
                      <Button variant="ghost" size="icon" class="h-8 w-8">
                        <MoreHorizontal class="h-4 w-4" />
                        <span class="sr-only">{{ t('common.actions.openMenu') }}</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem @click="handleRowClick(log)">
                        <Eye class="mr-2 h-4 w-4" />
                        {{ t('admin.actions.viewDetails') }}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            </template>
            <TableRow v-else>
              <TableCell colspan="6" class="text-muted-foreground h-24 text-center">
                {{ t('common.labels.noResults') }}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>

      <div class="flex items-center justify-between px-2">
        <div class="text-muted-foreground flex items-center gap-2 text-sm">
          <span>{{ t('common.labels.rowsPerPage') }}</span>
          <Select :model-value="String(pageSize)" @update:model-value="handlePageSizeChange">
            <SelectTrigger class="h-8 w-17.5">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="10">10</SelectItem>
              <SelectItem value="20">20</SelectItem>
              <SelectItem value="50">50</SelectItem>
              <SelectItem value="100">100</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div class="flex items-center gap-2">
          <span class="text-muted-foreground text-sm">
            {{
              t('common.labels.pageOf', { current: currentPage, total: Math.max(totalPages, 1) })
            }}
          </span>
          <div class="flex gap-1">
            <Button
              variant="outline"
              size="sm"
              :disabled="!canPreviousPage || auditLogsLoading"
              @click="handlePreviousPage"
            >
              {{ t('common.actions.previous') }}
            </Button>
            <Button
              variant="outline"
              size="sm"
              :disabled="!canNextPage || auditLogsLoading"
              @click="handleNextPage"
            >
              {{ t('common.actions.next') }}
            </Button>
          </div>
        </div>
      </div>
    </CardContent>
  </Card>
</template>
