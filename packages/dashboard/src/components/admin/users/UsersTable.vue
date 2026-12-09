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
  ShieldCheck,
  CalendarIcon,
  X,
  UserRoundCheck,
} from 'lucide-vue-next';
import type { AdminUserQueryDto, AdminUserResponseDto } from '@/types';
import { AdminUserSortField, Role as RoleConst } from '@/types';
import type { Role } from '@/types';
import { formatRelativeTime } from '@/utils/formatRelativeTime';
import { useAdminUsers } from '@/composables/useAdminUsers';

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

const props = defineProps<{
  canImpersonate?: (user: AdminUserResponseDto) => boolean;
}>();

const emit = defineEmits<{
  rowClick: [user: AdminUserResponseDto];
  impersonate: [user: AdminUserResponseDto];
}>();

const { t } = useI18n();

const {
  users,
  usersMeta,
  usersQuery,
  usersSearchInput,
  usersLoading,
  fetchUsers,
  setUsersPage,
  setUsersPageSize,
  setUsersFilter,
  setUsersSort,
  clearUsersDateRange,
} = useAdminUsers();

const roleFilter = ref<Role | 'all'>('all');
const emailVerifiedFilter = ref<'all' | 'verified' | 'unverified'>('all');
const dateRange = ref({
  start: undefined,
  end: undefined,
}) as Ref<DateRange>;

const currentPage = computed(() => usersMeta.value?.currentPage ?? 1);
const totalPages = computed(() => usersMeta.value?.totalPages ?? 1);
const pageSize = computed(() => usersMeta.value?.itemsPerPage ?? 10);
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

function handleSort(field: AdminUserQueryDto['sortBy']) {
  setUsersSort(field);
}

function handlePreviousPage() {
  if (canPreviousPage.value) {
    setUsersPage(currentPage.value - 1);
  }
}

function handleNextPage() {
  if (canNextPage.value) {
    setUsersPage(currentPage.value + 1);
  }
}

function handlePageSizeChange(
  value: string | number | bigint | boolean | Record<string, unknown> | null,
) {
  if (value != null) {
    setUsersPageSize(Number(value));
  }
}

function handleRowClick(user: AdminUserResponseDto) {
  emit('rowClick', user);
}

function getInitials(user: {
  firstName?: string | null;
  lastName?: string | null;
  username: string;
}): string {
  if (user.firstName && user.lastName) {
    return `${user.firstName[0]}${user.lastName[0]}`.toUpperCase();
  }
  return user.username.slice(0, 2).toUpperCase();
}

function getSortIcon(field: AdminUserQueryDto['sortBy']) {
  if (usersQuery.value.sortBy !== field) return null;
  return usersQuery.value.sortOrder === 'asc' ? ChevronUp : ChevronDown;
}

function handleClearDateRange() {
  dateRange.value = { start: undefined, end: undefined };
  clearUsersDateRange();
}

watch([roleFilter, emailVerifiedFilter], () => {
  const filters: Partial<AdminUserQueryDto> = {};

  if (roleFilter.value !== 'all') {
    filters.role = roleFilter.value;
  } else {
    filters.role = undefined;
  }

  if (emailVerifiedFilter.value !== 'all') {
    filters.emailVerified = emailVerifiedFilter.value === 'verified';
  } else {
    filters.emailVerified = undefined;
  }

  setUsersFilter(filters);
});

watch(dateRange, (range) => {
  setUsersFilter({
    createdFrom: range.start?.toString(),
    createdTo: range.end?.toString(),
  });
});

onMounted(fetchUsers);
</script>

<template>
  <Card>
    <CardContent class="space-y-4 pt-6">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Input
          v-model="usersSearchInput"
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

          <Select v-model="roleFilter">
            <SelectTrigger class="h-8 w-auto min-w-[120px]">
              <SelectValue :placeholder="t('admin.filters.allRoles')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                {{ t('admin.filters.allRoles') }}
              </SelectItem>
              <SelectItem :value="RoleConst.ADMIN">
                {{ t('roles.admin') }}
              </SelectItem>
              <SelectItem :value="RoleConst.USER">
                {{ t('roles.user') }}
              </SelectItem>
            </SelectContent>
          </Select>

          <Select v-model="emailVerifiedFilter">
            <SelectTrigger class="h-8 w-auto min-w-[140px]">
              <SelectValue :placeholder="t('admin.filters.allVerification')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                {{ t('admin.filters.allVerification') }}
              </SelectItem>
              <SelectItem value="verified">
                {{ t('admin.filters.verified') }}
              </SelectItem>
              <SelectItem value="unverified">
                {{ t('admin.filters.unverified') }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div
        v-if="usersLoading"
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
              <TableHead>{{ t('admin.table.user') }}</TableHead>
              <TableHead>{{ t('admin.table.email') }}</TableHead>
              <TableHead
                class="cursor-pointer select-none"
                @click="handleSort(AdminUserSortField.USERNAME)"
              >
                <div class="flex items-center gap-1">
                  {{ t('admin.table.role') }}
                  <component
                    :is="getSortIcon(AdminUserSortField.USERNAME)"
                    v-if="getSortIcon(AdminUserSortField.USERNAME)"
                    class="h-4 w-4"
                  />
                </div>
              </TableHead>
              <TableHead
                class="cursor-pointer select-none"
                @click="handleSort(AdminUserSortField.ORGANIZATION_COUNT)"
              >
                <div class="flex items-center gap-1">
                  {{ t('admin.table.organizations') }}
                  <component
                    :is="getSortIcon(AdminUserSortField.ORGANIZATION_COUNT)"
                    v-if="getSortIcon(AdminUserSortField.ORGANIZATION_COUNT)"
                    class="h-4 w-4"
                  />
                </div>
              </TableHead>
              <TableHead>{{ t('admin.table.verified') }}</TableHead>
              <TableHead
                class="cursor-pointer select-none"
                @click="handleSort(AdminUserSortField.CREATED_AT)"
              >
                <div class="flex items-center gap-1">
                  {{ t('admin.table.created') }}
                  <component
                    :is="getSortIcon(AdminUserSortField.CREATED_AT)"
                    v-if="getSortIcon(AdminUserSortField.CREATED_AT)"
                    class="h-4 w-4"
                  />
                </div>
              </TableHead>
              <TableHead class="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="users.length">
              <TableRow
                v-for="user in users"
                :key="user.id"
                class="cursor-pointer"
                @click="handleRowClick(user)"
              >
                <TableCell>
                  <div class="flex items-center gap-3">
                    <Avatar class="h-8 w-8">
                      <AvatarImage
                        v-if="user.avatar?.url"
                        :src="user.avatar.url"
                        :alt="user.username"
                      />
                      <AvatarFallback>{{ getInitials(user) }}</AvatarFallback>
                    </Avatar>
                    <div>
                      <div class="font-medium">
                        {{ user.username }}
                      </div>
                      <div
                        v-if="user.firstName || user.lastName"
                        class="text-muted-foreground text-sm"
                      >
                        {{ [user.firstName, user.lastName].filter(Boolean).join(' ') }}
                      </div>
                    </div>
                  </div>
                </TableCell>
                <TableCell class="text-muted-foreground">
                  {{ user.email }}
                </TableCell>
                <TableCell>
                  <Badge :variant="user.role === RoleConst.ADMIN ? 'default' : 'secondary'">
                    <ShieldCheck
                      v-if="user.role === RoleConst.ADMIN"
                      class="mr-1 h-3 w-3"
                    />
                    {{ t(`roles.${user.role}`) }}
                  </Badge>
                </TableCell>
                <TableCell>
                  {{ user.organizationCount }}
                </TableCell>
                <TableCell>
                  <Badge
                    :variant="user.emailVerifiedAt ? 'secondary' : 'outline'"
                    :class="
                      user.emailVerifiedAt
                        ? 'border-green-500/50 bg-green-500/10 text-green-600'
                        : 'text-muted-foreground'
                    "
                  >
                    <Check
                      v-if="user.emailVerifiedAt"
                      class="mr-1 h-3 w-3"
                    />
                    {{
                      user.emailVerifiedAt
                        ? t('admin.filters.verified')
                        : t('admin.filters.unverified')
                    }}
                  </Badge>
                </TableCell>
                <TableCell class="text-muted-foreground">
                  {{ formatRelativeTime(user.createdAt) }}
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
                      <DropdownMenuItem @click="handleRowClick(user)">
                        <Eye class="mr-2 h-4 w-4" />
                        {{ t('admin.actions.viewDetails') }}
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        v-if="props.canImpersonate?.(user)"
                        @click="emit('impersonate', user)"
                      >
                        <UserRoundCheck class="mr-2 h-4 w-4" />
                        {{ t('admin.actions.impersonate') }}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            </template>
            <TableRow v-else>
              <TableCell
                colspan="7"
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
              :disabled="!canPreviousPage || usersLoading"
              @click="handlePreviousPage"
            >
              {{ t('common.actions.previous') }}
            </Button>
            <Button
              variant="outline"
              size="sm"
              :disabled="!canNextPage || usersLoading"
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
