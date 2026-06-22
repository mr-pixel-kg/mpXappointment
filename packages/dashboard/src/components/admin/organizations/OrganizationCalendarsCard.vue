<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { Calendar, ExternalLink, Plus } from 'lucide-vue-next';
import type { CalendarResponseDto, CalendarQueryDto, PaginationMeta } from '@/types';
import { calendarsApi } from '@/api/calendars.api';
import { getApiErrorMessage } from '@/utils/error';
import { formatRelativeTime } from '@/utils/formatRelativeTime';
import { buildReturnState } from '@/composables/useReturnNavigation';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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

const props = defineProps<{
  organizationId: string;
}>();

const emit = defineEmits<{
  'open-create-calendar': [];
}>();

const { t } = useI18n();
const route = useRoute();
const router = useRouter();

const calendars = ref<CalendarResponseDto[]>([]);
const meta = ref<PaginationMeta | null>(null);
const query = ref<CalendarQueryDto>({
  page: 1,
  limit: 5,
});
const isLoading = ref(false);

const currentPage = computed(() => meta.value?.currentPage ?? 1);
const totalPages = computed(() => meta.value?.totalPages ?? 1);
const canPreviousPage = computed(() => currentPage.value > 1);
const canNextPage = computed(() => currentPage.value < totalPages.value);

async function fetchCalendars() {
  isLoading.value = true;
  try {
    const response = await calendarsApi.findAll(props.organizationId, query.value);
    calendars.value = response.items;
    meta.value = response.meta;
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('errors.generic')));
  } finally {
    isLoading.value = false;
  }
}

function handlePreviousPage() {
  if (canPreviousPage.value) {
    query.value = { ...query.value, page: currentPage.value - 1 };
  }
}

function handleNextPage() {
  if (canNextPage.value) {
    query.value = { ...query.value, page: currentPage.value + 1 };
  }
}

function getInitials(calendar: CalendarResponseDto): string {
  return calendar.name.slice(0, 2).toUpperCase();
}

function navigateToCalendar(calendar: CalendarResponseDto) {
  router.push({
    name: 'admin-calendar-detail',
    params: {
      organizationId: props.organizationId,
      calendarId: calendar.id,
    },
    state: buildReturnState(route),
  });
}

watch(query, fetchCalendars, { deep: true });
onMounted(fetchCalendars);
</script>

<template>
  <Card>
    <CardHeader class="flex flex-row items-center justify-between">
      <div class="flex items-center gap-2">
        <Calendar class="text-muted-foreground h-5 w-5" />
        <div>
          <CardTitle>{{ t('admin.organizations.calendars.title') }}</CardTitle>
          <CardDescription>{{ t('admin.organizations.calendars.description') }}</CardDescription>
        </div>
      </div>
      <Button
        variant="outline"
        size="sm"
        @click="emit('open-create-calendar')"
      >
        <Plus class="mr-2 h-4 w-4" />
        {{ t('common.actions.create') }}
      </Button>
    </CardHeader>
    <CardContent>
      <div
        v-if="isLoading"
        class="space-y-3"
      >
        <Skeleton class="h-12 w-full" />
        <Skeleton class="h-12 w-full" />
        <Skeleton class="h-12 w-full" />
      </div>

      <template v-else>
        <div class="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{{ t('admin.organizations.calendars.name') }}</TableHead>
                <TableHead>{{ t('admin.organizations.calendars.slug') }}</TableHead>
                <TableHead>{{ t('admin.organizations.calendars.status') }}</TableHead>
                <TableHead>{{ t('admin.organizations.calendars.created') }}</TableHead>
                <TableHead class="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              <template v-if="calendars.length">
                <TableRow
                  v-for="calendar in calendars"
                  :key="calendar.id"
                  class="cursor-pointer"
                  @click="navigateToCalendar(calendar)"
                >
                  <TableCell>
                    <div class="flex items-center gap-3">
                      <Avatar class="h-8 w-8">
                        <AvatarImage
                          v-if="calendar.avatar?.url"
                          :src="calendar.avatar.url"
                          :alt="calendar.name"
                        />
                        <AvatarFallback
                          :style="calendar.color ? { backgroundColor: calendar.color } : {}"
                          style="color: white"
                        >
                          {{ getInitials(calendar) }}
                        </AvatarFallback>
                      </Avatar>
                      <div class="font-medium">
                        {{ calendar.name }}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell class="text-muted-foreground font-mono text-sm">
                    {{ calendar.slug }}
                  </TableCell>
                  <TableCell>
                    <Badge
                      :variant="calendar.isActive ? 'secondary' : 'outline'"
                      :class="
                        calendar.isActive
                          ? 'border-green-500/50 bg-green-500/10 text-green-600'
                          : 'text-muted-foreground'
                      "
                    >
                      {{
                        calendar.isActive ? t('admin.common.active') : t('admin.common.inactive')
                      }}
                    </Badge>
                  </TableCell>
                  <TableCell class="text-muted-foreground">
                    {{ formatRelativeTime(calendar.createdAt) }}
                  </TableCell>
                  <TableCell
                    class="text-right"
                    @click.stop
                  >
                    <Button
                      variant="ghost"
                      size="icon"
                      class="h-8 w-8"
                      @click="navigateToCalendar(calendar)"
                    >
                      <ExternalLink class="h-4 w-4" />
                      <span class="sr-only">{{ t('admin.actions.viewDetails') }}</span>
                    </Button>
                  </TableCell>
                </TableRow>
              </template>
              <TableRow v-else>
                <TableCell
                  colspan="5"
                  class="text-muted-foreground h-24 text-center"
                >
                  {{ t('admin.organizations.calendars.noCalendars') }}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>

        <div
          v-if="meta && meta.totalPages > 1"
          class="mt-4 flex items-center justify-end gap-2"
        >
          <span class="text-muted-foreground text-sm">
            {{ t('common.labels.pageOf', { current: currentPage, total: totalPages }) }}
          </span>
          <div class="flex gap-1">
            <Button
              variant="outline"
              size="sm"
              :disabled="!canPreviousPage || isLoading"
              @click="handlePreviousPage"
            >
              {{ t('common.actions.previous') }}
            </Button>
            <Button
              variant="outline"
              size="sm"
              :disabled="!canNextPage || isLoading"
              @click="handleNextPage"
            >
              {{ t('common.actions.next') }}
            </Button>
          </div>
        </div>
      </template>
    </CardContent>
  </Card>
</template>
