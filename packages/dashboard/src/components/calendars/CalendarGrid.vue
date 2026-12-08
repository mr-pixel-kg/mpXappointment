<script setup lang="ts">
import { computed, ref, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { CalendarX2, Search, ChevronRight } from 'lucide-vue-next';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { useUiPreferencesStore } from '@/stores/ui-preferences.store';
import { useOrganizationStore } from '@/stores/organization.store';
import { storeToRefs } from 'pinia';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import CalendarCard from './CalendarCard.vue';
import PromotedLinksSheet from './PromotedLinksSheet.vue';
import { getContrastColor } from '@/utils/color';
import { useTags } from '@/composables/useTags';
import {
  CalendarRole,
  CalendarVisibility,
  type CalendarResponseDto,
  type CalendarQueryDto,
  type PaginationMeta,
  type TagResponseDto,
} from '@/types';

const { t } = useI18n();

const props = defineProps<{
  calendars: CalendarResponseDto[];
  meta: PaginationMeta | null;
  isLoading?: boolean;
  searchValue: string;
}>();

const emit = defineEmits<{
  'update:searchValue': [value: string];
  pageChange: [page: number];
  pageSizeChange: [size: number];
  filterChange: [filters: Partial<CalendarQueryDto>];
  calendarClick: [calendar: CalendarResponseDto];
}>();

const uiStore = useUiPreferencesStore();
const organizationStore = useOrganizationStore();
const { currentOrganizationId } = storeToRefs(organizationStore);

const statusFilter = ref<string>(uiStore.get('filter:calendars:status', 'all'));
const visibilityFilter = ref<string>(uiStore.get('filter:calendars:visibility', 'all'));
const roleFilter = ref<string>(uiStore.get('filter:calendars:role', 'all'));

function buildFiltersFromState(): Partial<CalendarQueryDto> {
  return {
    isActive:
      statusFilter.value === 'active'
        ? true
        : statusFilter.value === 'inactive'
          ? false
          : undefined,
    visibility:
      visibilityFilter.value !== 'all' ? (visibilityFilter.value as CalendarVisibility) : undefined,
    role: roleFilter.value !== 'all' ? (roleFilter.value as CalendarRole) : undefined,
  };
}

function handleStatusChange(
  value: string | number | bigint | boolean | Record<string, unknown> | null,
) {
  statusFilter.value = String(value ?? 'all');
  uiStore.set('filter:calendars:status', statusFilter.value);
  emit('filterChange', buildFiltersFromState());
}

function handleVisibilityChange(
  value: string | number | bigint | boolean | Record<string, unknown> | null,
) {
  visibilityFilter.value = String(value ?? 'all');
  uiStore.set('filter:calendars:visibility', visibilityFilter.value);
  emit('filterChange', buildFiltersFromState());
}

function handleRoleChange(
  value: string | number | bigint | boolean | Record<string, unknown> | null,
) {
  roleFilter.value = String(value ?? 'all');
  uiStore.set('filter:calendars:role', roleFilter.value);
  emit('filterChange', buildFiltersFromState());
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
    const size = Number(value);
    emit('pageSizeChange', size);
  }
}

function handleCalendarClick(calendar: CalendarResponseDto) {
  emit('calendarClick', calendar);
}

const promotedLinksCalendar = ref<CalendarResponseDto | null>(null);
const promotedLinksOpen = ref(false);

function handleShowPromotedLinks(calendar: CalendarResponseDto) {
  promotedLinksCalendar.value = calendar;
  promotedLinksOpen.value = true;
}

function getGroupKey(tagId: string): string {
  return `${currentOrganizationId.value ?? ''}:${tagId}`;
}

function handleGroupToggle(tagId: string, open: boolean) {
  uiStore.set(`collapsed:${getGroupKey(tagId)}`, !open);
}

const { tags: orgTags, fetchTags } = useTags();
onMounted(() => {
  fetchTags();
  emit('filterChange', buildFiltersFromState());
});

const groupedSections = computed(() => {
  const tagPositionMap = new Map(orgTags.value.map((t, i) => [t.id, i]));

  const itemGroupMap = new Map<string, string>();
  const groupTags = new Map<string, TagResponseDto>();

  for (const cal of props.calendars) {
    const calGroupTags = (cal.tags ?? []).filter((t) => t.isGroup);
    if (!calGroupTags.length) continue;

    const bestTag = calGroupTags.reduce((best, tag) =>
      (tagPositionMap.get(tag.id) ?? Infinity) < (tagPositionMap.get(best.id) ?? Infinity)
        ? tag
        : best,
    );

    itemGroupMap.set(cal.id, bestTag.id);
    if (!groupTags.has(bestTag.id)) groupTags.set(bestTag.id, bestTag);
  }

  const sections: { tag: TagResponseDto; items: CalendarResponseDto[] }[] = [];
  for (const tag of groupTags.values()) {
    const items = props.calendars.filter((c) => itemGroupMap.get(c.id) === tag.id);
    if (items.length) sections.push({ tag, items });
  }

  sections.sort(
    (a, b) => (tagPositionMap.get(a.tag.id) ?? 0) - (tagPositionMap.get(b.tag.id) ?? 0),
  );
  return sections;
});

const hasGroups = computed(() => groupedSections.value.length > 0);

const ungroupedItems = computed(() => {
  if (!hasGroups.value) return props.calendars;
  const groupedIds = new Set(groupedSections.value.flatMap((s) => s.items.map((c) => c.id)));
  return props.calendars.filter((c) => !groupedIds.has(c.id));
});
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

      <Select
        :model-value="statusFilter"
        @update:model-value="handleStatusChange"
      >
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

      <Select
        :model-value="visibilityFilter"
        @update:model-value="handleVisibilityChange"
      >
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

      <Select
        :model-value="roleFilter"
        @update:model-value="handleRoleChange"
      >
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

    <div
      v-if="props.isLoading"
      class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
    >
      <Skeleton
        v-for="i in 6"
        :key="i"
        class="h-48 rounded-lg"
      />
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

    <div
      v-else-if="hasGroups"
      class="space-y-4"
    >
      <div
        v-if="ungroupedItems.length"
        class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
      >
        <CalendarCard
          v-for="calendar in ungroupedItems"
          :key="calendar.id"
          :calendar="calendar"
          @click="handleCalendarClick(calendar)"
          @show-promoted-links="handleShowPromotedLinks(calendar)"
        />
      </div>

      <Collapsible
        v-for="group in groupedSections"
        :key="group.tag.id"
        :default-open="!uiStore.get(`collapsed:${getGroupKey(group.tag.id)}`, false)"
        @update:open="(open: boolean) => handleGroupToggle(group.tag.id, open)"
      >
        <CollapsibleTrigger
          class="hover:bg-muted/50 flex w-full items-center gap-2 rounded-md px-1 py-2"
        >
          <ChevronRight
            class="text-muted-foreground h-4 w-4 shrink-0 transition-transform duration-200 [[data-state=open]>&]:rotate-90"
          />
          <Badge
            class="shrink-0"
            :style="{
              backgroundColor: group.tag.color || '#6b7280',
              color: getContrastColor(group.tag.color),
              borderColor: group.tag.color || '#6b7280',
            }"
          >
            {{ group.tag.name }}
          </Badge>
          <span class="text-muted-foreground text-xs">{{ group.items.length }}</span>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div class="mt-2 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            <CalendarCard
              v-for="calendar in group.items"
              :key="calendar.id"
              :calendar="calendar"
              @click="handleCalendarClick(calendar)"
              @show-promoted-links="handleShowPromotedLinks(calendar)"
            />
          </div>
        </CollapsibleContent>
      </Collapsible>
    </div>

    <div
      v-else
      class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
    >
      <CalendarCard
        v-for="calendar in props.calendars"
        :key="calendar.id"
        :calendar="calendar"
        @click="handleCalendarClick(calendar)"
        @show-promoted-links="handleShowPromotedLinks(calendar)"
      />
    </div>

    <div
      v-if="props.calendars.length > 0"
      class="flex items-center justify-between px-2"
    >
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
            <SelectItem value="12">
              12
            </SelectItem>
            <SelectItem value="24">
              24
            </SelectItem>
            <SelectItem value="48">
              48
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

    <PromotedLinksSheet
      v-model:open="promotedLinksOpen"
      :calendar="promotedLinksCalendar"
      :organization-id="currentOrganizationId ?? ''"
    />
  </div>
</template>
