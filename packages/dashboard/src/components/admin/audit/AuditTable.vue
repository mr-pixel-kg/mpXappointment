<script setup lang="ts">
import { ref, computed, onMounted, watch, type Ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useDebounceFn } from '@vueuse/core';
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
  Search,
  Globe,
  Link,
} from 'lucide-vue-next';
import type { AuditLogsQueryDto, AuditLogResponseDto } from '@/types';
import { AuditLogSortField, ActorType, AuditStatus } from '@/types';
import { formatRelativeTime } from '@/utils/formatRelativeTime';
import { useAdminAudit } from '@/composables/useAdminAudit';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
import CalendarSearchFilter from './CalendarSearchFilter.vue';
import FormSearchFilter from './FormSearchFilter.vue';
import EventTypeSearchFilter from './EventTypeSearchFilter.vue';
import type { SelectedUser } from './UserSearchFilter.vue';
import type { SelectedOrganization } from '@/components/admin';
import type { SelectedCalendar } from './CalendarSearchFilter.vue';
import type { SelectedForm } from './FormSearchFilter.vue';

interface Props {
  userId?: string;
  organizationId?: string;
  calendarId?: string;
  formId?: string;
  title?: string;
  description?: string;
  defaultPageSize?: number;
  showExport?: boolean;
  showUserFilter?: boolean;
  showOrganizationFilter?: boolean;
  showDateFilter?: boolean;
  showStatusFilter?: boolean;
  showActorTypeFilter?: boolean;
  showEventTypeFilter?: boolean;
  showSearchInput?: boolean;
  showCalendarFilter?: boolean;
  showFormFilter?: boolean;
  showResourceTypeFilter?: boolean;
  showIpAddressFilter?: boolean;
  showCorrelationIdFilter?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  showExport: true,
  showUserFilter: true,
  showOrganizationFilter: true,
  showDateFilter: true,
  showStatusFilter: true,
  showActorTypeFilter: true,
  showEventTypeFilter: true,
  showSearchInput: true,
  showCalendarFilter: true,
  showFormFilter: true,
  showResourceTypeFilter: true,
  showIpAddressFilter: true,
  showCorrelationIdFilter: true,
});

const emit = defineEmits<{
  rowClick: [log: AuditLogResponseDto];
}>();

const { t } = useI18n();

const initialQuery: Partial<AuditLogsQueryDto> = {};
if (props.userId) {
  initialQuery.actorId = props.userId;
}
if (props.organizationId) {
  initialQuery.resourceId = props.organizationId;
  initialQuery.resourceType = 'organization';
}
if (props.calendarId) {
  initialQuery.resourceId = props.calendarId;
  initialQuery.resourceType = 'calendar';
}
if (props.formId) {
  initialQuery.resourceId = props.formId;
  initialQuery.resourceType = 'form';
}
if (props.defaultPageSize) {
  initialQuery.limit = props.defaultPageSize;
}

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
} = useAdminAudit(initialQuery);

const statusFilter = ref<'all' | 'success' | 'failure'>('all');
const actorTypeFilter = ref<'all' | 'user' | 'system' | 'service'>('all');
const selectedEventTypes = ref<string[]>([]);
const dateRange = ref({
  start: undefined,
  end: undefined,
}) as Ref<DateRange>;
const selectedUser = ref<SelectedUser | null>(null);
const selectedOrganization = ref<SelectedOrganization | null>(null);
const selectedCalendar = ref<SelectedCalendar | null>(null);
const selectedForm = ref<SelectedForm | null>(null);
const searchInput = ref('');
const resourceTypeFilter = ref('all');
const ipAddressInput = ref('');
const correlationIdInput = ref('');

const currentPage = computed(() => auditLogsMeta.value?.currentPage ?? 1);
const totalPages = computed(() => auditLogsMeta.value?.totalPages ?? 1);
const pageSize = computed(() => auditLogsMeta.value?.itemsPerPage ?? 20);
const canPreviousPage = computed(() => currentPage.value > 1);
const canNextPage = computed(() => currentPage.value < totalPages.value);
const hasInvalidIpInput = computed(
  () => ipAddressInput.value.trim() !== '' && !isValidIpAddress(ipAddressInput.value.trim()),
);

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

const resourceTypeOptions = [
  'user',
  'organization',
  'calendar',
  'form',
  'appointment',
  'membership',
  'invitation',
  'session',
  'media',
  'calendar_form',
  'calendar_member',
  'organization_quota',
  'plugin',
] as const;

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
  if (org) {
    selectedCalendar.value = null;
    selectedForm.value = null;
  }
  setAuditLogsFilter({
    resourceId: org?.id ?? undefined,
    resourceType: org ? 'organization' : undefined,
  });
});

watch(selectedCalendar, (cal) => {
  if (cal) {
    selectedOrganization.value = null;
    selectedForm.value = null;
  }
  setAuditLogsFilter({
    resourceId: cal?.id ?? undefined,
    resourceType: cal ? 'calendar' : undefined,
  });
});

watch(selectedForm, (form) => {
  if (form) {
    selectedOrganization.value = null;
    selectedCalendar.value = null;
  }
  setAuditLogsFilter({
    resourceId: form?.id ?? undefined,
    resourceType: form ? 'form' : undefined,
  });
});

watch(resourceTypeFilter, (value) => {
  if (value !== 'all') {
    selectedOrganization.value = null;
    selectedCalendar.value = null;
    selectedForm.value = null;
  }
  setAuditLogsFilter({
    resourceId: undefined,
    resourceType: value !== 'all' ? value : undefined,
  });
});

const debouncedSearch = useDebounceFn((value: string) => {
  setAuditLogsFilter({ search: value || undefined });
}, 300);
watch(searchInput, (value) => debouncedSearch(value));

function isValidIpAddress(value: string): boolean {
  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(value)) {
    return value.split('.').every((octet) => {
      const n = Number(octet);
      return n >= 0 && n <= 255;
    });
  }
  return /^[0-9a-fA-F:]+$/.test(value) && value.includes(':');
}

const debouncedIpAddress = useDebounceFn((value: string) => {
  const trimmed = value.trim();
  if (!trimmed) {
    setAuditLogsFilter({ ipAddress: undefined });
  } else if (isValidIpAddress(trimmed)) {
    setAuditLogsFilter({ ipAddress: trimmed });
  }
}, 300);
watch(ipAddressInput, (value) => debouncedIpAddress(value));

const debouncedCorrelationId = useDebounceFn((value: string) => {
  setAuditLogsFilter({ correlationId: value || undefined });
}, 300);
watch(correlationIdInput, (value) => debouncedCorrelationId(value));

onMounted(() => {
  fetchAuditLogs();
  fetchEventTypes();
});
</script>

<template>
  <Card>
    <CardHeader v-if="props.title">
      <CardTitle>{{ props.title }}</CardTitle>
      <CardDescription v-if="props.description">
        {{ props.description }}
      </CardDescription>
    </CardHeader>
    <CardContent
      class="space-y-4"
      :class="{ 'pt-6': !props.title }"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap gap-2">
          <div
            v-if="props.showSearchInput"
            class="relative inline-flex items-center"
          >
            <Search class="text-foreground absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2" />
            <Input
              v-model="searchInput"
              :placeholder="t('admin.audit.searchPlaceholder')"
              class="w-48 pl-9"
            />
            <button
              v-if="searchInput"
              type="button"
              class="hover:text-destructive text-muted-foreground absolute top-1/2 right-2 -translate-y-1/2"
              @click="searchInput = ''"
            >
              <X class="h-4 w-4" />
            </button>
          </div>

          <UserSearchFilter
            v-if="props.showUserFilter"
            v-model="selectedUser"
          />
          <OrganizationSearchFilter
            v-if="props.showOrganizationFilter"
            v-model="selectedOrganization"
          />
          <CalendarSearchFilter
            v-if="props.showCalendarFilter"
            v-model="selectedCalendar"
          />
          <FormSearchFilter
            v-if="props.showFormFilter"
            v-model="selectedForm"
          />

          <Popover v-if="props.showDateFilter">
            <PopoverTrigger as-child>
              <Button
                variant="outline"
                :class="hasDateRange ? 'border-primary' : ''"
              >
                <CalendarIcon class="mr-2 h-4 w-4" />
                {{ dateRangeLabel }}
              </Button>
            </PopoverTrigger>
            <PopoverContent
              class="w-auto p-0"
              align="end"
            >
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
                <RangeCalendar
                  v-model="dateRange"
                  :number-of-months="2"
                />
              </div>
            </PopoverContent>
          </Popover>

          <Select
            v-if="props.showStatusFilter"
            v-model="statusFilter"
          >
            <SelectTrigger class="h-8 w-auto min-w-30">
              <SelectValue :placeholder="t('admin.filters.allStatus')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                {{ t('admin.filters.allStatus') }}
              </SelectItem>
              <SelectItem value="success">
                {{ t('admin.audit.statusSuccess') }}
              </SelectItem>
              <SelectItem value="failure">
                {{ t('admin.audit.statusFailure') }}
              </SelectItem>
            </SelectContent>
          </Select>

          <Select
            v-if="props.showActorTypeFilter"
            v-model="actorTypeFilter"
          >
            <SelectTrigger class="h-8 w-auto min-w-30">
              <SelectValue :placeholder="t('admin.filters.allActors')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                {{ t('admin.filters.allActors') }}
              </SelectItem>
              <SelectItem value="user">
                {{ t('admin.audit.actorUser') }}
              </SelectItem>
              <SelectItem value="system">
                {{ t('admin.audit.actorSystem') }}
              </SelectItem>
              <SelectItem value="service">
                {{ t('admin.audit.actorService') }}
              </SelectItem>
            </SelectContent>
          </Select>

          <Select
            v-if="props.showResourceTypeFilter"
            v-model="resourceTypeFilter"
          >
            <SelectTrigger class="h-8 w-auto min-w-30">
              <SelectValue :placeholder="t('admin.filters.allResourceTypes')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                {{ t('admin.filters.allResourceTypes') }}
              </SelectItem>
              <SelectItem
                v-for="rt in resourceTypeOptions"
                :key="rt"
                :value="rt"
              >
                {{ t(`admin.filters.resourceType.${rt}`) }}
              </SelectItem>
            </SelectContent>
          </Select>

          <EventTypeSearchFilter
            v-if="props.showEventTypeFilter && eventTypes.length > 0"
            v-model="selectedEventTypes"
            :event-types="eventTypes"
          />

          <div
            v-if="props.showIpAddressFilter"
            class="relative inline-flex items-center"
          >
            <Globe class="text-foreground absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2" />
            <Input
              v-model="ipAddressInput"
              :placeholder="t('admin.audit.ipAddressPlaceholder')"
              class="w-36 pl-9"
            />
            <button
              v-if="ipAddressInput"
              type="button"
              class="hover:text-destructive text-muted-foreground absolute top-1/2 right-2 -translate-y-1/2"
              @click="ipAddressInput = ''"
            >
              <X class="h-4 w-4" />
            </button>
          </div>

          <div
            v-if="props.showCorrelationIdFilter"
            class="relative inline-flex items-center"
          >
            <Link class="text-foreground absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2" />
            <Input
              v-model="correlationIdInput"
              :placeholder="t('admin.audit.correlationIdPlaceholder')"
              class="w-40 pl-9"
            />
            <button
              v-if="correlationIdInput"
              type="button"
              class="hover:text-destructive text-muted-foreground absolute top-1/2 right-2 -translate-y-1/2"
              @click="correlationIdInput = ''"
            >
              <X class="h-4 w-4" />
            </button>
          </div>
        </div>

        <DropdownMenu v-if="props.showExport">
          <DropdownMenuTrigger as-child>
            <Button
              variant="outline"
              size="sm"
              :disabled="isExporting"
            >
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

      <div
        v-if="auditLogsLoading && !hasInvalidIpInput"
        class="space-y-3"
      >
        <Skeleton class="h-12 w-full" />
        <Skeleton class="h-12 w-full" />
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
            <template v-if="!hasInvalidIpInput && auditLogs.length">
              <TableRow
                v-for="log in auditLogs"
                :key="log.id"
                class="cursor-pointer"
                @click="handleRowClick(log)"
              >
                <TableCell>
                  <div class="font-medium">
                    {{ log.eventType }}
                  </div>
                </TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="font-medium">{{ getActorDisplay(log) }}</span>
                    <span class="text-muted-foreground text-xs">{{ log.actorType }}</span>
                    <span
                      v-if="log.impersonator"
                      class="text-xs text-amber-600"
                    >
                      {{ t('admin.audit.impersonatedBy', { name: log.impersonator.username }) }}
                    </span>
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
                    <Check
                      v-if="log.status === AuditStatus.SUCCESS"
                      class="mr-1 h-3 w-3"
                    />
                    <X
                      v-else
                      class="mr-1 h-3 w-3"
                    />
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
                <TableCell
                  class="text-right"
                  @click.stop
                >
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
              <TableCell
                colspan="6"
                class="text-muted-foreground h-24 text-center"
              >
                {{ t('common.labels.noResults') }}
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
              <SelectItem
                v-if="props.defaultPageSize && props.defaultPageSize <= 10"
                value="5"
              >
                5
              </SelectItem>
              <SelectItem value="10">
                10
              </SelectItem>
              <SelectItem value="20">
                20
              </SelectItem>
              <SelectItem value="50">
                50
              </SelectItem>
              <SelectItem value="100">
                100
              </SelectItem>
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
