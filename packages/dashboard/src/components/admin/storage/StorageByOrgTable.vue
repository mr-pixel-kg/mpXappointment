<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { ChevronUp, ChevronDown } from 'lucide-vue-next';
import type { StorageByOrgQueryDto } from '@/types';
import { StorageByOrgSortField } from '@/types';
import { useAdminStorageOrgs } from '@/composables/useAdminStorageOrgs';
import { buildReturnState } from '@/composables/useReturnNavigation';

import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const props = defineProps<{
  formatBytes: (bytes: string | number) => string;
}>();

const { t } = useI18n();
const route = useRoute();
const router = useRouter();

const {
  storageOrgs,
  storageOrgsMeta,
  storageOrgsQuery,
  storageOrgsSearchInput,
  storageOrgsLoading,
  fetchStorageOrgs,
  setPage,
  setPageSize,
  setSort,
} = useAdminStorageOrgs();

const currentPage = computed(() => storageOrgsMeta.value?.currentPage ?? 1);
const totalPages = computed(() => storageOrgsMeta.value?.totalPages ?? 1);
const pageSize = computed(() => storageOrgsMeta.value?.itemsPerPage ?? 10);
const canPreviousPage = computed(() => currentPage.value > 1);
const canNextPage = computed(() => currentPage.value < totalPages.value);

function getInitials(name: string): string {
  return name.slice(0, 2).toUpperCase();
}

function handleSort(field: StorageByOrgQueryDto['sortBy']) {
  setSort(field);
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

function handleRowClick(organizationId: string) {
  router.push({
    name: 'admin-organization-detail',
    params: { organizationId },
    state: buildReturnState(route),
  });
}

function getSortIcon(field: StorageByOrgQueryDto['sortBy']) {
  if (storageOrgsQuery.value.sortBy !== field) return null;
  return storageOrgsQuery.value.sortOrder === 'asc' ? ChevronUp : ChevronDown;
}

onMounted(fetchStorageOrgs);
</script>

<template>
  <Card>
    <CardContent class="space-y-4 pt-6">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Input
          v-model="storageOrgsSearchInput"
          :placeholder="t('common.actions.search')"
          class="max-w-sm"
        />
      </div>

      <div
        v-if="storageOrgsLoading"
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
                @click="handleSort(StorageByOrgSortField.ORGANIZATION_NAME)"
              >
                <div class="flex items-center gap-1">
                  {{ t('admin.table.organization') }}
                  <component
                    :is="getSortIcon(StorageByOrgSortField.ORGANIZATION_NAME)"
                    v-if="getSortIcon(StorageByOrgSortField.ORGANIZATION_NAME)"
                    class="h-4 w-4"
                  />
                </div>
              </TableHead>
              <TableHead
                class="cursor-pointer select-none"
                @click="handleSort(StorageByOrgSortField.FILE_COUNT)"
              >
                <div class="flex items-center gap-1">
                  {{ t('admin.storage.table.files') }}
                  <component
                    :is="getSortIcon(StorageByOrgSortField.FILE_COUNT)"
                    v-if="getSortIcon(StorageByOrgSortField.FILE_COUNT)"
                    class="h-4 w-4"
                  />
                </div>
              </TableHead>
              <TableHead
                class="cursor-pointer select-none"
                @click="handleSort(StorageByOrgSortField.TOTAL_SIZE)"
              >
                <div class="flex items-center gap-1">
                  {{ t('admin.storage.table.storageUsed') }}
                  <component
                    :is="getSortIcon(StorageByOrgSortField.TOTAL_SIZE)"
                    v-if="getSortIcon(StorageByOrgSortField.TOTAL_SIZE)"
                    class="h-4 w-4"
                  />
                </div>
              </TableHead>
              <TableHead>
                {{ t('admin.storage.table.share') }}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="storageOrgs.length">
              <TableRow
                v-for="org in storageOrgs"
                :key="org.organizationId"
                class="cursor-pointer"
                @click="handleRowClick(org.organizationId)"
              >
                <TableCell>
                  <div class="flex items-center gap-3">
                    <Avatar class="h-8 w-8">
                      <AvatarImage
                        v-if="org.logoUrl"
                        :src="org.logoUrl"
                        :alt="org.organizationName"
                      />
                      <AvatarFallback>{{ getInitials(org.organizationName) }}</AvatarFallback>
                    </Avatar>
                    <div>
                      <div class="font-medium">
                        {{ org.organizationName }}
                      </div>
                      <div class="text-muted-foreground text-sm">
                        {{ org.organizationSlug }}
                      </div>
                    </div>
                  </div>
                </TableCell>
                <TableCell class="tabular-nums">
                  {{ org.count.toLocaleString() }}
                </TableCell>
                <TableCell class="tabular-nums">
                  {{ props.formatBytes(org.totalSize) }}
                </TableCell>
                <TableCell>
                  <div class="flex items-center gap-2">
                    <div class="bg-muted h-2 w-16 overflow-hidden rounded-full">
                      <div
                        class="bg-primary h-full rounded-full transition-all duration-500"
                        :style="{ width: `${org.percentage}%` }"
                      />
                    </div>
                    <span class="text-muted-foreground text-xs tabular-nums">
                      {{ org.percentage.toFixed(1) }}%
                    </span>
                  </div>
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
              :disabled="!canPreviousPage || storageOrgsLoading"
              @click="handlePreviousPage"
            >
              {{ t('common.actions.previous') }}
            </Button>
            <Button
              variant="outline"
              size="sm"
              :disabled="!canNextPage || storageOrgsLoading"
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
