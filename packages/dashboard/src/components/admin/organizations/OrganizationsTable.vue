<script setup lang="ts">
import { ref, computed, onMounted, watch, type Ref } from 'vue';
import { useI18n } from 'vue-i18n';
import type { DateRange } from 'reka-ui';
import {
  MoreHorizontal,
  Eye,
  ChevronUp,
  ChevronDown,
  Check,
  X,
  CalendarIcon,
} from 'lucide-vue-next';
import type { AdminOrganizationQueryDto, AdminOrganizationResponseDto } from '@/types';
import { AdminOrganizationSortField } from '@/types';
import { formatRelativeTime } from '@/utils/formatRelativeTime';
import { useAdminOrganizations } from '@/composables/useAdminOrganizations';

import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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

const emit = defineEmits<{
  rowClick: [organization: AdminOrganizationResponseDto];
}>();

const { t } = useI18n();

const {
  organizations,
  organizationsMeta,
  organizationsQuery,
  organizationsSearchInput,
  organizationsLoading,
  fetchOrganizations,
  setOrganizationsPage,
  setOrganizationsPageSize,
  setOrganizationsFilter,
  setOrganizationsSort,
  clearOrganizationsDateRange,
} = useAdminOrganizations();

const quotaFilter = ref<'all' | 'withQuota' | 'withoutQuota'>('all');
const quotaActiveFilter = ref<'all' | 'active' | 'inactive'>('all');
const dateRange = ref({
  start: undefined,
  end: undefined,
}) as Ref<DateRange>;

const currentPage = computed(() => organizationsMeta.value?.currentPage ?? 1);
const totalPages = computed(() => organizationsMeta.value?.totalPages ?? 1);
const pageSize = computed(() => organizationsMeta.value?.itemsPerPage ?? 10);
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

function handleSort(field: AdminOrganizationQueryDto['sortBy']) {
  setOrganizationsSort(field);
}

function handlePreviousPage() {
  if (canPreviousPage.value) {
    setOrganizationsPage(currentPage.value - 1);
  }
}

function handleNextPage() {
  if (canNextPage.value) {
    setOrganizationsPage(currentPage.value + 1);
  }
}

function handlePageSizeChange(
  value: string | number | bigint | boolean | Record<string, unknown> | null,
) {
  if (value != null) {
    setOrganizationsPageSize(Number(value));
  }
}

function handleRowClick(org: AdminOrganizationResponseDto) {
  emit('rowClick', org);
}

function getInitials(org: { name: string }): string {
  return org.name.slice(0, 2).toUpperCase();
}

function getSortIcon(field: AdminOrganizationQueryDto['sortBy']) {
  if (organizationsQuery.value.sortBy !== field) return null;
  return organizationsQuery.value.sortOrder === 'asc' ? ChevronUp : ChevronDown;
}

function handleClearDateRange() {
  dateRange.value = { start: undefined, end: undefined };
  clearOrganizationsDateRange();
}

watch([quotaFilter, quotaActiveFilter], () => {
  const filters: Partial<AdminOrganizationQueryDto> = {};

  if (quotaFilter.value !== 'all') {
    filters.hasQuota = quotaFilter.value === 'withQuota';
  } else {
    filters.hasQuota = undefined;
  }

  if (quotaActiveFilter.value !== 'all') {
    filters.quotaActive = quotaActiveFilter.value === 'active';
  } else {
    filters.quotaActive = undefined;
  }

  setOrganizationsFilter(filters);
});

watch(dateRange, (range) => {
  setOrganizationsFilter({
    createdFrom: range.start?.toString(),
    createdTo: range.end?.toString(),
  });
});

function refresh() {
  fetchOrganizations();
}

onMounted(fetchOrganizations);

defineExpose({ refresh });
</script>

<template>
  <Card>
    <CardContent class="space-y-4 pt-6">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Input
          v-model="organizationsSearchInput"
          :placeholder="t('common.actions.search')"
          class="max-w-sm"
        />
        <div class="flex flex-wrap gap-2">
          <Popover>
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
                  <span class="text-sm font-medium">{{ t('admin.filters.createdDate') }}</span>
                  <Button
                    v-if="hasDateRange"
                    variant="ghost"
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

          <Select v-model="quotaFilter">
            <SelectTrigger class="h-8 w-auto min-w-30">
              <SelectValue :placeholder="t('admin.filters.allQuota')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                {{ t('admin.filters.allQuota') }}
              </SelectItem>
              <SelectItem value="withQuota">
                {{ t('admin.filters.hasQuota') }}
              </SelectItem>
              <SelectItem value="withoutQuota">
                {{ t('admin.filters.noQuota') }}
              </SelectItem>
            </SelectContent>
          </Select>

          <Select v-model="quotaActiveFilter">
            <SelectTrigger class="h-8 w-auto min-w-[120px]">
              <SelectValue :placeholder="t('admin.filters.allStatus')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                {{ t('admin.filters.allStatus') }}
              </SelectItem>
              <SelectItem value="active">
                {{ t('admin.filters.active') }}
              </SelectItem>
              <SelectItem value="inactive">
                {{ t('admin.filters.inactive') }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div
        v-if="organizationsLoading"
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
                @click="handleSort(AdminOrganizationSortField.NAME)"
              >
                <div class="flex items-center gap-1">
                  {{ t('admin.table.organization') }}
                  <component
                    :is="getSortIcon(AdminOrganizationSortField.NAME)"
                    v-if="getSortIcon(AdminOrganizationSortField.NAME)"
                    class="h-4 w-4"
                  />
                </div>
              </TableHead>
              <TableHead>{{ t('admin.table.quota') }}</TableHead>
              <TableHead
                class="cursor-pointer select-none"
                @click="handleSort(AdminOrganizationSortField.CREATED_AT)"
              >
                <div class="flex items-center gap-1">
                  {{ t('admin.table.created') }}
                  <component
                    :is="getSortIcon(AdminOrganizationSortField.CREATED_AT)"
                    v-if="getSortIcon(AdminOrganizationSortField.CREATED_AT)"
                    class="h-4 w-4"
                  />
                </div>
              </TableHead>
              <TableHead class="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="organizations.length">
              <TableRow
                v-for="org in organizations"
                :key="org.id"
                class="cursor-pointer"
                @click="handleRowClick(org)"
              >
                <TableCell>
                  <div class="flex items-center gap-3">
                    <Avatar class="h-8 w-8">
                      <AvatarImage
                        v-if="org.logo?.url"
                        :src="org.logo.url"
                        :alt="org.name"
                      />
                      <AvatarFallback>{{ getInitials(org) }}</AvatarFallback>
                    </Avatar>
                    <div>
                      <div class="font-medium">
                        {{ org.name }}
                      </div>
                      <div class="text-muted-foreground text-sm">
                        {{ org.slug }}
                      </div>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <template v-if="org.quota">
                    <Badge
                      :variant="org.quota.isActive ? 'secondary' : 'outline'"
                      :class="
                        org.quota.isActive
                          ? 'border-green-500/50 bg-green-500/10 text-green-600'
                          : 'text-muted-foreground'
                      "
                    >
                      <Check
                        v-if="org.quota.isActive"
                        class="mr-1 h-3 w-3"
                      />
                      <X
                        v-else
                        class="mr-1 h-3 w-3"
                      />
                      {{
                        org.quota.isActive ? t('admin.filters.active') : t('admin.filters.inactive')
                      }}
                    </Badge>
                    <div class="text-muted-foreground mt-1 text-xs">
                      {{ org.quota.maxUsers }} {{ t('admin.table.users') }},
                      {{ org.quota.maxCalendars }} {{ t('admin.table.calendars').toLowerCase() }}
                    </div>
                  </template>
                  <span
                    v-else
                    class="text-muted-foreground text-sm"
                  >{{
                    t('admin.filters.noQuota')
                  }}</span>
                </TableCell>
                <TableCell class="text-muted-foreground">
                  {{ formatRelativeTime(org.createdAt) }}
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
                      <DropdownMenuItem @click="handleRowClick(org)">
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
                colspan="4"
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
              <SelectItem value="5">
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
              :disabled="!canPreviousPage || organizationsLoading"
              @click="handlePreviousPage"
            >
              {{ t('common.actions.previous') }}
            </Button>
            <Button
              variant="outline"
              size="sm"
              :disabled="!canNextPage || organizationsLoading"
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
