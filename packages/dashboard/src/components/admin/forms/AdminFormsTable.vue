<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { MoreHorizontal, Eye, ChevronUp, ChevronDown } from 'lucide-vue-next';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import type { AdminFormResponseDto, AdminFormQueryDto } from '@/types';
import { AdminFormSortField, FormVisibility } from '@/types';
import { formatRelativeTime } from '@/utils/formatRelativeTime';
import { useAdminForms } from '@/composables/useAdminForms';
import { buildReturnState } from '@/composables/useReturnNavigation';
import type { SelectedOrganization } from '@/components/admin';
import { OrganizationSearchFilter } from '@/components/admin/audit';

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
  rowClick: [form: AdminFormResponseDto, organizationId: string];
}>();

const { t } = useI18n();
const route = useRoute();
const router = useRouter();

const {
  forms,
  formsMeta,
  formsQuery,
  formsSearchInput,
  formsLoading,
  fetchForms,
  setFormsPage,
  setFormsPageSize,
  setFormsFilter,
  setFormsSort,
} = useAdminForms();

const selectedOrganization = ref<SelectedOrganization | null>(null);
const statusFilter = ref<'all' | 'active' | 'inactive'>('all');
const visibilityFilter = ref<'all' | 'PRIVATE' | 'ORGANIZATION'>('all');

const currentPage = computed(() => formsMeta.value?.currentPage ?? 1);
const totalPages = computed(() => formsMeta.value?.totalPages ?? 1);
const pageSize = computed(() => formsMeta.value?.itemsPerPage ?? 10);
const canPreviousPage = computed(() => currentPage.value > 1);
const canNextPage = computed(() => currentPage.value < totalPages.value);

function handleSort(field: AdminFormQueryDto['sortBy']) {
  setFormsSort(field);
}

function getSortIcon(field: AdminFormQueryDto['sortBy']) {
  if (formsQuery.value.sortBy !== field) return null;
  return formsQuery.value.sortOrder === 'asc' ? ChevronUp : ChevronDown;
}

function handlePreviousPage() {
  if (canPreviousPage.value) {
    setFormsPage(currentPage.value - 1);
  }
}

function handleNextPage() {
  if (canNextPage.value) {
    setFormsPage(currentPage.value + 1);
  }
}

function handlePageSizeChange(
  value: string | number | bigint | boolean | Record<string, unknown> | null,
) {
  if (value != null) {
    setFormsPageSize(Number(value));
  }
}

function handleRowClick(form: AdminFormResponseDto) {
  emit('rowClick', form, form.organizationId);
}

function navigateToOrganization(organizationId: string) {
  router.push({
    name: 'admin-organization-detail',
    params: { organizationId },
    state: buildReturnState(route),
  });
}

watch(selectedOrganization, (org) => {
  setFormsFilter({ organizationId: org?.id ?? undefined });
});

watch([statusFilter, visibilityFilter], () => {
  const filters: Partial<AdminFormQueryDto> = {};

  if (statusFilter.value !== 'all') {
    filters.isActive = statusFilter.value === 'active';
  } else {
    filters.isActive = undefined;
  }

  if (visibilityFilter.value !== 'all') {
    filters.visibility =
      visibilityFilter.value === 'PRIVATE' ? FormVisibility.PRIVATE : FormVisibility.ORGANIZATION;
  } else {
    filters.visibility = undefined;
  }

  setFormsFilter(filters);
});

onMounted(fetchForms);
</script>

<template>
  <Card>
    <CardContent class="space-y-4 pt-6">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Input
          v-model="formsSearchInput"
          :placeholder="t('common.actions.search')"
          class="max-w-sm"
        />
        <div class="flex flex-wrap gap-2">
          <OrganizationSearchFilter v-model="selectedOrganization" />
          <Select v-model="statusFilter">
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

          <Select v-model="visibilityFilter">
            <SelectTrigger class="h-8 w-auto min-w-[140px]">
              <SelectValue :placeholder="t('forms.filters.allVisibilities')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                {{ t('forms.filters.allVisibilities') }}
              </SelectItem>
              <SelectItem value="PRIVATE">
                {{ t('forms.visibility.private') }}
              </SelectItem>
              <SelectItem value="ORGANIZATION">
                {{ t('forms.visibility.organization') }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div
        v-if="formsLoading"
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
                @click="handleSort(AdminFormSortField.NAME)"
              >
                <div class="flex items-center gap-1">
                  {{ t('admin.forms.table.form') }}
                  <component
                    :is="getSortIcon(AdminFormSortField.NAME)"
                    v-if="getSortIcon(AdminFormSortField.NAME)"
                    class="h-4 w-4"
                  />
                </div>
              </TableHead>
              <TableHead>{{ t('admin.forms.table.organization') }}</TableHead>
              <TableHead>{{ t('admin.forms.table.slug') }}</TableHead>
              <TableHead>{{ t('admin.forms.table.status') }}</TableHead>
              <TableHead
                class="cursor-pointer select-none"
                @click="handleSort(AdminFormSortField.CREATED_AT)"
              >
                <div class="flex items-center gap-1">
                  {{ t('admin.forms.table.created') }}
                  <component
                    :is="getSortIcon(AdminFormSortField.CREATED_AT)"
                    v-if="getSortIcon(AdminFormSortField.CREATED_AT)"
                    class="h-4 w-4"
                  />
                </div>
              </TableHead>
              <TableHead class="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="forms.length">
              <TableRow
                v-for="form in forms"
                :key="form.id"
                class="cursor-pointer"
                @click="handleRowClick(form)"
              >
                <TableCell>
                  <div class="flex items-center gap-3">
                    <Avatar class="h-8 w-8">
                      <AvatarImage :src="form.faviconUrl ?? ''" />
                      <AvatarFallback
                        :style="form.color ? { backgroundColor: form.color, color: 'white' } : {}"
                      >
                        {{ form.name.slice(0, 2).toUpperCase() }}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <div class="font-medium">
                        {{ form.name }}
                      </div>
                    </div>
                  </div>
                </TableCell>
                <TableCell @click.stop>
                  <Button
                    variant="link"
                    class="h-auto p-0"
                    @click="navigateToOrganization(form.organizationId)"
                  >
                    {{ form.organizationName }}
                  </Button>
                </TableCell>
                <TableCell class="text-muted-foreground font-mono text-sm">
                  {{ form.slug }}
                </TableCell>
                <TableCell>
                  <Badge
                    :variant="form.isActive ? 'secondary' : 'outline'"
                    :class="
                      form.isActive
                        ? 'border-green-500/50 bg-green-500/10 text-green-600'
                        : 'text-muted-foreground'
                    "
                  >
                    {{ form.isActive ? t('admin.common.active') : t('admin.common.inactive') }}
                  </Badge>
                </TableCell>
                <TableCell class="text-muted-foreground">
                  {{ formatRelativeTime(form.createdAt) }}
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
                      <DropdownMenuItem @click="handleRowClick(form)">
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
              :disabled="!canPreviousPage || formsLoading"
              @click="handlePreviousPage"
            >
              {{ t('common.actions.previous') }}
            </Button>
            <Button
              variant="outline"
              size="sm"
              :disabled="!canNextPage || formsLoading"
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
