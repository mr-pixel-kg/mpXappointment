<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { MoreHorizontal, Eye, ChevronUp, ChevronDown, PowerOff } from 'lucide-vue-next';
import type { BookingInstanceResponseDto, BookingInstanceQueryDto } from '@/types';
import { BookingInstanceSortField, BookingInstanceStatus } from '@/types';
import { formatRelativeTime } from '@/utils/formatRelativeTime';
import { useAdminBookingRegistry } from '@/composables/useAdminBookingRegistry';

import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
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

const emit = defineEmits<{
  rowClick: [instance: BookingInstanceResponseDto];
  decommission: [id: string];
}>();

const { t } = useI18n();

const {
  instances,
  instancesMeta,
  instancesQuery,
  instancesSearchInput,
  instancesLoading,
  fetchInstances,
  setPage,
  setPageSize,
  setFilter,
  setSort,
} = useAdminBookingRegistry();

const statusFilter = ref<'all' | BookingInstanceStatus>('all');

const currentPage = computed(() => instancesMeta.value?.currentPage ?? 1);
const totalPages = computed(() => instancesMeta.value?.totalPages ?? 1);
const pageSize = computed(() => instancesMeta.value?.itemsPerPage ?? 10);
const canPreviousPage = computed(() => currentPage.value > 1);
const canNextPage = computed(() => currentPage.value < totalPages.value);

function handleSort(field: BookingInstanceQueryDto['sortBy']) {
  setSort(field);
}

function getSortIcon(field: BookingInstanceQueryDto['sortBy']) {
  if (instancesQuery.value.sortBy !== field) return null;
  return instancesQuery.value.sortOrder === 'asc' ? ChevronUp : ChevronDown;
}

function handlePreviousPage() {
  if (canPreviousPage.value) {
    setPage(currentPage.value - 1);
  }
}

function handleNextPage() {
  if (canNextPage.value) {
    setPage(currentPage.value + 1);
  }
}

function handlePageSizeChange(
  value: string | number | bigint | boolean | Record<string, unknown> | null,
) {
  if (value != null) {
    setPageSize(Number(value));
  }
}

function handleRowClick(instance: BookingInstanceResponseDto) {
  emit('rowClick', instance);
}

function getStatusVariant(status: BookingInstanceStatus) {
  switch (status) {
    case BookingInstanceStatus.HEALTHY:
      return 'secondary';
    case BookingInstanceStatus.UNHEALTHY:
      return 'secondary';
    case BookingInstanceStatus.DEAD:
      return 'destructive';
    case BookingInstanceStatus.DEREGISTERED:
      return 'outline';
    default:
      return 'outline';
  }
}

function getStatusClass(status: BookingInstanceStatus) {
  switch (status) {
    case BookingInstanceStatus.HEALTHY:
      return 'border-green-500/50 bg-green-500/10 text-green-600';
    case BookingInstanceStatus.UNHEALTHY:
      return 'border-yellow-500/50 bg-yellow-500/10 text-yellow-600';
    case BookingInstanceStatus.DEAD:
      return '';
    case BookingInstanceStatus.DEREGISTERED:
      return 'text-muted-foreground';
    default:
      return '';
  }
}

function truncateId(id: string): string {
  return id.length > 12 ? `${id.slice(0, 12)}…` : id;
}

watch(statusFilter, (value) => {
  setFilter({ status: value === 'all' ? undefined : value });
});

onMounted(fetchInstances);
</script>

<template>
  <Card>
    <CardContent class="space-y-4 pt-6">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Input
          v-model="instancesSearchInput"
          :placeholder="t('common.actions.search')"
          class="max-w-sm"
        />
        <div class="flex flex-wrap gap-2">
          <Select v-model="statusFilter">
            <SelectTrigger class="h-8 w-auto min-w-[140px]">
              <SelectValue :placeholder="t('admin.bookingRegistry.filters.allStatus')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                {{
                  t('admin.bookingRegistry.filters.allStatus')
                }}
              </SelectItem>
              <SelectItem :value="BookingInstanceStatus.HEALTHY">
                {{
                  t('admin.bookingRegistry.status.healthy')
                }}
              </SelectItem>
              <SelectItem :value="BookingInstanceStatus.UNHEALTHY">
                {{
                  t('admin.bookingRegistry.status.unhealthy')
                }}
              </SelectItem>
              <SelectItem :value="BookingInstanceStatus.DEAD">
                {{
                  t('admin.bookingRegistry.status.dead')
                }}
              </SelectItem>
              <SelectItem :value="BookingInstanceStatus.DEREGISTERED">
                {{
                  t('admin.bookingRegistry.status.deregistered')
                }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div
        v-if="instancesLoading"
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
              <TableHead>{{ t('admin.bookingRegistry.table.instance') }}</TableHead>
              <TableHead>{{ t('admin.bookingRegistry.table.instanceVersion') }}</TableHead>
              <TableHead>{{ t('admin.bookingRegistry.table.bookingModuleVersion') }}</TableHead>
              <TableHead>{{ t('admin.bookingRegistry.table.baseUrl') }}</TableHead>
              <TableHead>{{ t('admin.bookingRegistry.table.status') }}</TableHead>
              <TableHead
                class="cursor-pointer select-none"
                @click="handleSort(BookingInstanceSortField.LAST_HEARTBEAT)"
              >
                <div class="flex items-center gap-1">
                  {{ t('admin.bookingRegistry.table.lastHeartbeat') }}
                  <component
                    :is="getSortIcon(BookingInstanceSortField.LAST_HEARTBEAT)"
                    v-if="getSortIcon(BookingInstanceSortField.LAST_HEARTBEAT)"
                    class="h-4 w-4"
                  />
                </div>
              </TableHead>
              <TableHead
                class="cursor-pointer select-none"
                @click="handleSort(BookingInstanceSortField.REGISTERED_AT)"
              >
                <div class="flex items-center gap-1">
                  {{ t('admin.bookingRegistry.table.registeredAt') }}
                  <component
                    :is="getSortIcon(BookingInstanceSortField.REGISTERED_AT)"
                    v-if="getSortIcon(BookingInstanceSortField.REGISTERED_AT)"
                    class="h-4 w-4"
                  />
                </div>
              </TableHead>
              <TableHead class="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="instances.length">
              <TableRow
                v-for="instance in instances"
                :key="instance.id"
                class="cursor-pointer"
                @click="handleRowClick(instance)"
              >
                <TableCell>
                  <div>
                    <div class="font-mono text-sm font-medium">
                      {{ truncateId(instance.instanceId) }}
                    </div>
                    <div
                      v-if="instance.organization"
                      class="text-muted-foreground text-xs"
                    >
                      {{ instance.organization.name }}
                    </div>
                  </div>
                </TableCell>
                <TableCell class="text-muted-foreground font-mono text-sm">
                  {{ instance.instanceVersion }}
                </TableCell>
                <TableCell class="text-muted-foreground font-mono text-sm">
                  {{ instance.bookingModuleVersion }}
                </TableCell>
                <TableCell class="text-muted-foreground max-w-[200px] truncate text-sm">
                  {{ instance.baseUrl }}
                </TableCell>
                <TableCell>
                  <Badge
                    :variant="getStatusVariant(instance.status)"
                    :class="getStatusClass(instance.status)"
                  >
                    {{ t(`admin.bookingRegistry.status.${instance.status}`) }}
                  </Badge>
                </TableCell>
                <TableCell class="text-muted-foreground">
                  {{ formatRelativeTime(instance.lastHeartbeat) }}
                </TableCell>
                <TableCell class="text-muted-foreground">
                  {{ formatRelativeTime(instance.registeredAt) }}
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
                      <DropdownMenuItem @click="handleRowClick(instance)">
                        <Eye class="mr-2 h-4 w-4" />
                        {{ t('admin.actions.viewDetails') }}
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        v-if="instance.status !== BookingInstanceStatus.DEREGISTERED"
                        class="text-destructive"
                        @click="emit('decommission', instance.id)"
                      >
                        <PowerOff class="mr-2 h-4 w-4" />
                        {{ t('admin.bookingRegistry.actions.decommission') }}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            </template>
            <TableRow v-else>
              <TableCell
                colspan="8"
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
              :disabled="!canPreviousPage || instancesLoading"
              @click="handlePreviousPage"
            >
              {{ t('common.actions.previous') }}
            </Button>
            <Button
              variant="outline"
              size="sm"
              :disabled="!canNextPage || instancesLoading"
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
