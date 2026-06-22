<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import {
  FileText,
  Plus,
  MoreHorizontal,
  Pencil,
  Unlink,
  ExternalLink,
  Globe,
  Server,
} from 'lucide-vue-next';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import type {
  CalendarFormResponseDto,
  CalendarFormQueryDto,
  OrgBookingInstanceResponseDto,
  PaginationMeta,
} from '@/types';
import { calendarFormsApi } from '@/api/calendar-forms.api';
import { getApiErrorMessage } from '@/utils/error';
import { useBookingInstances } from '@/composables/useBookingInstances';
import { buildReturnState } from '@/composables/useReturnNavigation';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const props = defineProps<{
  organizationId: string;
  calendarId: string;
  orgSlug: string;
  calendarSlug: string;
}>();

const emit = defineEmits<{
  'open-attach-form': [];
  'open-edit-form': [calendarForm: CalendarFormResponseDto];
  'open-detach-form': [calendarForm: CalendarFormResponseDto];
}>();

const { t } = useI18n();
const route = useRoute();
const router = useRouter();

const organizationIdRef = computed(() => props.organizationId);
const { healthyInstances, fetchInstances: fetchBookingInstances } =
  useBookingInstances(organizationIdRef);

const globalInstances = computed(() =>
  healthyInstances.value.filter((i) => i.organizationSlug === null),
);
const customInstances = computed(() =>
  healthyInstances.value.filter((i) => i.organizationSlug !== null),
);

const calendarForms = ref<CalendarFormResponseDto[]>([]);
const meta = ref<PaginationMeta | null>(null);
const query = ref<CalendarFormQueryDto>({
  page: 1,
  limit: 10,
});
const isLoading = ref(false);

const currentPage = computed(() => meta.value?.currentPage ?? 1);
const totalPages = computed(() => meta.value?.totalPages ?? 1);
const canPreviousPage = computed(() => currentPage.value > 1);
const canNextPage = computed(() => currentPage.value < totalPages.value);

async function fetchCalendarForms() {
  isLoading.value = true;
  try {
    const response = await calendarFormsApi.findAll(
      props.organizationId,
      props.calendarId,
      query.value,
    );
    calendarForms.value = response.items;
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

function navigateToForm(cf: CalendarFormResponseDto) {
  router.push({
    name: 'admin-form-detail',
    params: { organizationId: props.organizationId, formId: cf.form.id },
    state: buildReturnState(route),
  });
}

function openBookingLink(calendarFormSlug: string, instance: OrgBookingInstanceResponseDto) {
  const baseUrl = instance.baseUrl.replace(/\/+$/, '');
  const url =
    instance.organizationSlug === null
      ? `${baseUrl}/${props.orgSlug}/${props.calendarSlug}/${calendarFormSlug}`
      : `${baseUrl}/${props.calendarSlug}/${calendarFormSlug}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}

function formatBaseUrlLabel(baseUrl: string): string {
  try {
    return new URL(baseUrl).host;
  } catch {
    return baseUrl;
  }
}

watch(query, fetchCalendarForms, { deep: true });
onMounted(() => {
  fetchCalendarForms();
  fetchBookingInstances();
});

defineExpose({ fetchCalendarForms });
</script>

<template>
  <Card>
    <CardHeader class="flex flex-row items-center justify-between">
      <div class="flex items-center gap-2">
        <FileText class="text-muted-foreground h-5 w-5" />
        <div>
          <CardTitle>{{ t('admin.calendars.forms.title') }}</CardTitle>
          <CardDescription>{{ t('admin.calendars.forms.description') }}</CardDescription>
        </div>
      </div>
      <Button
        variant="outline"
        size="sm"
        @click="emit('open-attach-form')"
      >
        <Plus class="mr-2 h-4 w-4" />
        {{ t('admin.calendars.forms.attachForm') }}
      </Button>
    </CardHeader>
    <CardContent>
      <div
        v-if="isLoading"
        class="space-y-3"
      >
        <Skeleton class="h-12 w-full" />
        <Skeleton class="h-12 w-full" />
      </div>

      <template v-else>
        <div class="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{{ t('admin.calendars.forms.name') }}</TableHead>
                <TableHead>{{ t('admin.calendars.forms.slug') }}</TableHead>
                <TableHead>{{ t('admin.calendars.forms.status') }}</TableHead>
                <TableHead>{{ t('admin.calendars.forms.confirmation') }}</TableHead>
                <TableHead class="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              <template v-if="calendarForms.length">
                <TableRow
                  v-for="cf in calendarForms"
                  :key="cf.id"
                  class="cursor-pointer"
                  @click="navigateToForm(cf)"
                >
                  <TableCell>
                    <div class="flex items-center gap-3">
                      <Avatar class="h-8 w-8">
                        <AvatarImage :src="cf.form.faviconUrl ?? ''" />
                        <AvatarFallback class="bg-muted">
                          <FileText class="text-muted-foreground h-4 w-4" />
                        </AvatarFallback>
                      </Avatar>
                      <div class="flex items-center gap-1">
                        <span class="font-medium">{{ cf.form.name }}</span>
                        <template v-if="cf.isActive && healthyInstances.length > 0">
                          <DropdownMenu v-if="healthyInstances.length > 1">
                            <DropdownMenuTrigger
                              as-child
                              @click.stop
                            >
                              <Button
                                variant="ghost"
                                size="icon"
                                class="h-6 w-6"
                                :title="t('calendars.settings.formsManager.openBookingLink')"
                              >
                                <ExternalLink class="h-3.5 w-3.5" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="start">
                              <template v-if="globalInstances.length > 0">
                                <DropdownMenuLabel class="text-muted-foreground text-xs">
                                  {{ t('calendars.settings.formsManager.globalInstance') }}
                                </DropdownMenuLabel>
                                <DropdownMenuItem
                                  v-for="inst in globalInstances"
                                  :key="inst.id"
                                  @click="openBookingLink(cf.slug, inst)"
                                >
                                  <Globe class="mr-2 h-3.5 w-3.5" />
                                  {{ formatBaseUrlLabel(inst.baseUrl) }}
                                </DropdownMenuItem>
                              </template>
                              <DropdownMenuSeparator
                                v-if="globalInstances.length > 0 && customInstances.length > 0"
                              />
                              <template v-if="customInstances.length > 0">
                                <DropdownMenuLabel class="text-muted-foreground text-xs">
                                  {{ t('calendars.settings.formsManager.customInstance') }}
                                </DropdownMenuLabel>
                                <DropdownMenuItem
                                  v-for="inst in customInstances"
                                  :key="inst.id"
                                  @click="openBookingLink(cf.slug, inst)"
                                >
                                  <Server class="mr-2 h-3.5 w-3.5" />
                                  {{ formatBaseUrlLabel(inst.baseUrl) }}
                                </DropdownMenuItem>
                              </template>
                            </DropdownMenuContent>
                          </DropdownMenu>
                          <Button
                            v-else
                            variant="ghost"
                            size="icon"
                            class="h-6 w-6"
                            :title="t('calendars.settings.formsManager.openBookingLink')"
                            @click.stop="openBookingLink(cf.slug, healthyInstances[0])"
                          >
                            <ExternalLink class="h-3.5 w-3.5" />
                          </Button>
                        </template>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell class="text-muted-foreground font-mono text-sm">
                    {{ cf.slug }}
                  </TableCell>
                  <TableCell>
                    <Badge
                      :variant="cf.isActive ? 'secondary' : 'outline'"
                      :class="
                        cf.isActive
                          ? 'border-green-500/50 bg-green-500/10 text-green-600'
                          : 'text-muted-foreground'
                      "
                    >
                      {{ cf.isActive ? t('admin.common.active') : t('admin.common.inactive') }}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      :variant="cf.confirmationRequired ? 'secondary' : 'outline'"
                      :class="
                        cf.confirmationRequired
                          ? 'border-yellow-500/50 bg-yellow-500/10 text-yellow-600'
                          : 'text-muted-foreground'
                      "
                    >
                      {{
                        cf.confirmationRequired
                          ? t('admin.calendars.forms.required')
                          : t('admin.calendars.forms.notRequired')
                      }}
                    </Badge>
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
                        <DropdownMenuItem @click="emit('open-edit-form', cf)">
                          <Pencil class="mr-2 h-4 w-4" />
                          {{ t('common.actions.edit') }}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          class="text-destructive"
                          @click="emit('open-detach-form', cf)"
                        >
                          <Unlink class="mr-2 h-4 w-4" />
                          {{ t('admin.calendars.forms.detach') }}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              </template>
              <TableRow v-else>
                <TableCell
                  colspan="5"
                  class="text-muted-foreground h-24 text-center"
                >
                  {{ t('admin.calendars.forms.noForms') }}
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
