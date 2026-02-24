<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { CalendarX2, Search } from 'lucide-vue-next';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import CalendarCard from './CalendarCard.vue';
import {
  CalendarRole,
  CalendarVisibility,
  type CalendarResponseDto,
  type CalendarQueryDto,
  type PaginationMeta,
} from '@/types';

const { t } = useI18n();

const props = defineProps<{
  calendars: CalendarResponseDto[];
  meta: PaginationMeta | null;
  isLoading?: boolean;
  searchValue: string;
  query?: CalendarQueryDto;
}>();

const emit = defineEmits<{
  'update:searchValue': [value: string];
  pageChange: [page: number];
  pageSizeChange: [size: number];
  filterChange: [filters: Partial<CalendarQueryDto>];
  calendarClick: [calendar: CalendarResponseDto];
}>();

const statusFilter = ref<string>('all');
const visibilityFilter = ref<string>('all');
const roleFilter = ref<string>('all');

watch(
  () => props.query,
  (query) => {
    if (query) {
      statusFilter.value =
        query.isActive === undefined ? 'all' : query.isActive ? 'active' : 'inactive';
      visibilityFilter.value = query.visibility ?? 'all';
      roleFilter.value = query.role ?? 'all';
    }
  },
  { immediate: true },
);

function handleStatusChange(
  value: string | number | bigint | boolean | Record<string, unknown> | null,
) {
  if (value === 'all') {
    emit('filterChange', { isActive: undefined });
  } else if (value === 'active') {
    emit('filterChange', { isActive: true });
  } else if (value === 'inactive') {
    emit('filterChange', { isActive: false });
  }
}

function handleVisibilityChange(
  value: string | number | bigint | boolean | Record<string, unknown> | null,
) {
  if (value === 'all') {
    emit('filterChange', { visibility: undefined });
  } else {
    emit('filterChange', { visibility: value as CalendarVisibility });
  }
}

function handleRoleChange(
  value: string | number | bigint | boolean | Record<string, unknown> | null,
) {
  if (value === 'all') {
    emit('filterChange', { role: undefined });
  } else {
    emit('filterChange', { role: value as CalendarRole });
  }
}

const currentPage = computed(() => props.meta?.currentPage ?? 1);
const totalPages = computed(() => props.meta?.totalPages ?? 1);
const pageSize = computed(() => props.meta?.itemsPerPage ?? 12);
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

function handleCalendarClick(calendar: CalendarResponseDto) {
  emit('calendarClick', calendar);
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-center gap-3">
      <div class="relative min-w-48 flex-1">
        <Search class="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
        <Input
          :model-value="props.searchValue"
          :placeholder="t('calendars.searchPlaceholder')"
          class="pl-9"
          @update:model-value="(value) => emit('update:searchValue', String(value))"
        />
      </div>

      <Select :model-value="statusFilter" @update:model-value="handleStatusChange">
        <SelectTrigger class="w-32">
          <SelectValue :placeholder="t('calendars.filters.status')" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">
            {{ t('calendars.filters.allStatuses') }}
          </SelectItem>
          <SelectItem value="active">
            {{ t('calendars.filters.active') }}
          </SelectItem>
          <SelectItem value="inactive">
            {{ t('calendars.filters.inactive') }}
          </SelectItem>
        </SelectContent>
      </Select>

      <Select :model-value="visibilityFilter" @update:model-value="handleVisibilityChange">
        <SelectTrigger class="w-36">
          <SelectValue :placeholder="t('calendars.filters.visibility')" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">
            {{ t('calendars.filters.allVisibilities') }}
          </SelectItem>
          <SelectItem :value="CalendarVisibility.PRIVATE">
            {{ t('calendars.visibility.private') }}
          </SelectItem>
          <SelectItem :value="CalendarVisibility.ORGANIZATION">
            {{ t('calendars.visibility.organization') }}
          </SelectItem>
        </SelectContent>
      </Select>

      <Select :model-value="roleFilter" @update:model-value="handleRoleChange">
        <SelectTrigger class="w-32">
          <SelectValue :placeholder="t('calendars.filters.role')" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">
            {{ t('calendars.filters.allRoles') }}
          </SelectItem>
          <SelectItem :value="CalendarRole.OWNER">
            {{ t('roles.calendar.owner') }}
          </SelectItem>
          <SelectItem :value="CalendarRole.EDITOR">
            {{ t('roles.calendar.editor') }}
          </SelectItem>
          <SelectItem :value="CalendarRole.VIEWER">
            {{ t('roles.calendar.viewer') }}
          </SelectItem>
        </SelectContent>
      </Select>
    </div>

    <div v-if="props.isLoading" class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      <Skeleton v-for="i in 6" :key="i" class="h-48 rounded-lg" />
    </div>

    <div
      v-else-if="props.calendars.length === 0"
      class="flex flex-col items-center justify-center rounded-lg border border-dashed py-16"
    >
      <CalendarX2 class="text-muted-foreground mb-4 h-12 w-12" />
      <p class="text-muted-foreground text-lg font-medium">
        {{ t('calendars.empty.title') }}
      </p>
      <p class="text-muted-foreground mt-1 text-sm">
        {{ props.searchValue ? t('calendars.empty.noResults') : t('calendars.empty.description') }}
      </p>
    </div>

    <div v-else class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      <CalendarCard
        v-for="calendar in props.calendars"
        :key="calendar.id"
        :calendar="calendar"
        @click="handleCalendarClick(calendar)"
      />
    </div>

    <div v-if="props.calendars.length > 0" class="flex items-center justify-between px-2">
      <div class="text-muted-foreground flex items-center gap-2 text-sm">
        <span>{{ t('common.labels.rowsPerPage') }}</span>
        <Select :model-value="String(pageSize)" @update:model-value="handlePageSizeChange">
          <SelectTrigger class="h-8 w-17.5">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="6"> 6 </SelectItem>
            <SelectItem value="12"> 12 </SelectItem>
            <SelectItem value="24"> 24 </SelectItem>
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
  </div>
</template>
