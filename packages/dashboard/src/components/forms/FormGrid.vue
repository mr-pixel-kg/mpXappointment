<script setup lang="ts">
import { computed, ref, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { FileX2, Search, ChevronRight } from 'lucide-vue-next';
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
import FormCard from './FormCard.vue';
import { getContrastColor } from '@/utils/color';
import { useTags } from '@/composables/useTags';
import {
  FormRole,
  FormVisibility,
  type FormResponseDto,
  type FormQueryDto,
  type PaginationMeta,
  type TagResponseDto,
} from '@/types';

const { t } = useI18n();

const props = defineProps<{
  forms: FormResponseDto[];
  meta: PaginationMeta | null;
  isLoading?: boolean;
  searchValue: string;
}>();

const emit = defineEmits<{
  'update:searchValue': [value: string];
  pageChange: [page: number];
  pageSizeChange: [size: number];
  filterChange: [filters: Partial<FormQueryDto>];
  formClick: [form: FormResponseDto];
}>();

const uiStore = useUiPreferencesStore();
const organizationStore = useOrganizationStore();
const { currentOrganizationId } = storeToRefs(organizationStore);

const statusFilter = ref<string>(uiStore.get('filter:forms:status', 'all'));
const visibilityFilter = ref<string>(uiStore.get('filter:forms:visibility', 'all'));
const roleFilter = ref<string>(uiStore.get('filter:forms:role', 'all'));

function buildFiltersFromState(): Partial<FormQueryDto> {
  return {
    isActive:
      statusFilter.value === 'active'
        ? true
        : statusFilter.value === 'inactive'
          ? false
          : undefined,
    visibility:
      visibilityFilter.value !== 'all' ? (visibilityFilter.value as FormVisibility) : undefined,
    role: roleFilter.value !== 'all' ? (roleFilter.value as FormRole) : undefined,
  };
}

function handleStatusChange(
  value: string | number | bigint | boolean | Record<string, unknown> | null,
) {
  statusFilter.value = String(value ?? 'all');
  uiStore.set('filter:forms:status', statusFilter.value);
  emit('filterChange', buildFiltersFromState());
}

function handleVisibilityChange(
  value: string | number | bigint | boolean | Record<string, unknown> | null,
) {
  visibilityFilter.value = String(value ?? 'all');
  uiStore.set('filter:forms:visibility', visibilityFilter.value);
  emit('filterChange', buildFiltersFromState());
}

function handleRoleChange(
  value: string | number | bigint | boolean | Record<string, unknown> | null,
) {
  roleFilter.value = String(value ?? 'all');
  uiStore.set('filter:forms:role', roleFilter.value);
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

function handleFormClick(form: FormResponseDto) {
  emit('formClick', form);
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

  for (const form of props.forms) {
    const formGroupTags = (form.tags ?? []).filter((t) => t.isGroup);
    if (!formGroupTags.length) continue;

    const bestTag = formGroupTags.reduce((best, tag) =>
      (tagPositionMap.get(tag.id) ?? Infinity) < (tagPositionMap.get(best.id) ?? Infinity)
        ? tag
        : best,
    );

    itemGroupMap.set(form.id, bestTag.id);
    if (!groupTags.has(bestTag.id)) groupTags.set(bestTag.id, bestTag);
  }

  const sections: { tag: TagResponseDto; items: FormResponseDto[] }[] = [];
  for (const tag of groupTags.values()) {
    const items = props.forms.filter((f) => itemGroupMap.get(f.id) === tag.id);
    if (items.length) sections.push({ tag, items });
  }

  sections.sort(
    (a, b) => (tagPositionMap.get(a.tag.id) ?? 0) - (tagPositionMap.get(b.tag.id) ?? 0),
  );
  return sections;
});

const hasGroups = computed(() => groupedSections.value.length > 0);

const ungroupedItems = computed(() => {
  if (!hasGroups.value) return props.forms;
  const groupedIds = new Set(groupedSections.value.flatMap((s) => s.items.map((f) => f.id)));
  return props.forms.filter((f) => !groupedIds.has(f.id));
});
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-center gap-3">
      <div class="relative min-w-48 flex-1">
        <Search class="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
        <Input
          :model-value="props.searchValue"
          :placeholder="t('forms.searchPlaceholder')"
          class="pl-9"
          @update:model-value="(value) => emit('update:searchValue', String(value))"
        />
      </div>

      <Select
        :model-value="statusFilter"
        @update:model-value="handleStatusChange"
      >
        <SelectTrigger class="w-32">
          <SelectValue :placeholder="t('forms.filters.status')" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">
            {{ t('forms.filters.allStatuses') }}
          </SelectItem>
          <SelectItem value="active">
            {{ t('forms.filters.active') }}
          </SelectItem>
          <SelectItem value="inactive">
            {{ t('forms.filters.inactive') }}
          </SelectItem>
        </SelectContent>
      </Select>

      <Select
        :model-value="visibilityFilter"
        @update:model-value="handleVisibilityChange"
      >
        <SelectTrigger class="w-36">
          <SelectValue :placeholder="t('forms.filters.visibility')" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">
            {{ t('forms.filters.allVisibilities') }}
          </SelectItem>
          <SelectItem :value="FormVisibility.PRIVATE">
            {{ t('forms.visibility.private') }}
          </SelectItem>
          <SelectItem :value="FormVisibility.ORGANIZATION">
            {{ t('forms.visibility.organization') }}
          </SelectItem>
        </SelectContent>
      </Select>

      <Select
        :model-value="roleFilter"
        @update:model-value="handleRoleChange"
      >
        <SelectTrigger class="w-32">
          <SelectValue :placeholder="t('forms.filters.role')" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">
            {{ t('forms.filters.allRoles') }}
          </SelectItem>
          <SelectItem :value="FormRole.OWNER">
            {{ t('roles.form.owner') }}
          </SelectItem>
          <SelectItem :value="FormRole.EDITOR">
            {{ t('roles.form.editor') }}
          </SelectItem>
          <SelectItem :value="FormRole.VIEWER">
            {{ t('roles.form.viewer') }}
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
      v-else-if="props.forms.length === 0"
      class="flex flex-col items-center justify-center rounded-lg border border-dashed py-16"
    >
      <FileX2 class="text-muted-foreground mb-4 h-12 w-12" />
      <p class="text-muted-foreground text-lg font-medium">
        {{ t('forms.empty.title') }}
      </p>
      <p class="text-muted-foreground mt-1 text-sm">
        {{ props.searchValue ? t('forms.empty.noResults') : t('forms.empty.description') }}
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
        <FormCard
          v-for="form in ungroupedItems"
          :key="form.id"
          :form="form"
          @click="handleFormClick(form)"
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
            <FormCard
              v-for="form in group.items"
              :key="form.id"
              :form="form"
              @click="handleFormClick(form)"
            />
          </div>
        </CollapsibleContent>
      </Collapsible>
    </div>

    <div
      v-else
      class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
    >
      <FormCard
        v-for="form in props.forms"
        :key="form.id"
        :form="form"
        @click="handleFormClick(form)"
      />
    </div>

    <div
      v-if="props.forms.length > 0"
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
  </div>
</template>
