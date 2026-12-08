<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import type { ColumnDef } from '@tanstack/vue-table';
import { FlexRender, getCoreRowModel, useVueTable } from '@tanstack/vue-table';
import { useRoute, useRouter } from 'vue-router';
import {
  MoreHorizontal,
  FileText,
  Unlink,
  Pencil,
  Power,
  ExternalLink,
  ClipboardList,
  Link,
  Code,
  Globe,
  Server,
  Megaphone,
} from 'lucide-vue-next';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import type {
  CalendarFormResponseDto,
  CalendarRole,
  OrgBookingInstanceResponseDto,
  PaginationMeta,
} from '@/types';
import { useBookingInstances } from '@/composables/useBookingInstances';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { BookingLinkPresetsSheet, EmbedEditorDialog } from '@/components/calendars/settings';
import { buildReturnState } from '@/composables/useReturnNavigation';
import { buildBookingUrl } from '@/utils/booking-url';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();

const props = defineProps<{
  forms: CalendarFormResponseDto[];
  meta: PaginationMeta | null;
  currentUserRole: CalendarRole | null;
  isLoading?: boolean;
  searchValue: string;
  orgSlug: string;
  calendarSlug: string;
  canManage?: boolean;
  organizationId?: string;
  calendarId?: string;
}>();

const emit = defineEmits<{
  editForm: [calendarForm: CalendarFormResponseDto];
  detachForm: [calendarFormId: string];
  toggleActive: [calendarFormId: string, isActive: boolean];
  togglePromoted: [calendarFormId: string, isPromoted: boolean];
  'update:searchValue': [value: string];
  pageChange: [page: number];
  pageSizeChange: [size: number];
  attachForm: [];
}>();

const organizationIdRef = computed(() => props.organizationId);
const { healthyInstances, fetchInstances: fetchBookingInstances } =
  useBookingInstances(organizationIdRef);

// TODO currently only global instances are shown in the future it should differ from instances that support embeds and not
const globalInstances = computed(() =>
  healthyInstances.value.filter((i) => i.organizationSlug === null),
);
const customInstances = computed(() =>
  healthyInstances.value.filter((i) => i.organizationSlug !== null),
);

onMounted(fetchBookingInstances);

const showDetachDialog = ref(false);
const formToDetach = ref<CalendarFormResponseDto | null>(null);
const presetsSheetOpen = ref(false);
const selectedFormForPresets = ref<CalendarFormResponseDto | null>(null);
const embedDialogOpen = ref(false);
const selectedFormForEmbed = ref<CalendarFormResponseDto | null>(null);

function openPresetsSheet(calendarForm: CalendarFormResponseDto) {
  selectedFormForPresets.value = calendarForm;
  presetsSheetOpen.value = true;
}

const canManageForms = computed(() => {
  if (props.canManage !== undefined) return props.canManage;
  return props.currentUserRole === 'owner' || props.currentUserRole === 'editor';
});

const columns: ColumnDef<CalendarFormResponseDto>[] = [
  {
    id: 'formName',
    accessorFn: (row) => row.form.name,
    header: () => t('calendars.settings.formsManager.formName'),
  },
  {
    id: 'slug',
    accessorFn: (row) => row.slug,
    header: () => t('calendars.settings.formsManager.slug'),
  },
  {
    id: 'status',
    accessorFn: (row) => row.isActive,
    header: () => t('calendars.settings.formsManager.status'),
  },
  {
    id: 'confirmation',
    accessorFn: (row) => row.confirmationRequired,
    header: () => t('calendars.settings.formsManager.confirmation'),
  },
  {
    id: 'actions',
    header: '',
  },
];

const table = useVueTable({
  get data() {
    return props.forms;
  },
  columns,
  getCoreRowModel: getCoreRowModel(),
  manualPagination: true,
  pageCount: props.meta?.totalPages ?? 0,
});

const currentPage = computed(() => props.meta?.currentPage ?? 1);
const totalPages = computed(() => props.meta?.totalPages ?? 1);
const pageSize = computed(() => props.meta?.itemsPerPage ?? 10);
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

function handleEditClick(calendarForm: CalendarFormResponseDto) {
  emit('editForm', calendarForm);
}

function handleToggleActive(calendarForm: CalendarFormResponseDto) {
  emit('toggleActive', calendarForm.id, !calendarForm.isActive);
}

function handleTogglePromoted(calendarForm: CalendarFormResponseDto) {
  emit('togglePromoted', calendarForm.id, !calendarForm.isPromoted);
}

function handleDetachClick(calendarForm: CalendarFormResponseDto) {
  formToDetach.value = calendarForm;
  showDetachDialog.value = true;
}

function confirmDetach() {
  if (formToDetach.value) {
    emit('detachForm', formToDetach.value.id);
  }
  showDetachDialog.value = false;
  formToDetach.value = null;
}

function openBookingLink(calendarFormSlug: string, instance: OrgBookingInstanceResponseDto) {
  const url = buildBookingUrl(instance, props.orgSlug, props.calendarSlug, calendarFormSlug);
  window.open(url, '_blank', 'noopener,noreferrer');
}

function formatBaseUrlLabel(baseUrl: string): string {
  try {
    return new URL(baseUrl).host;
  } catch {
    return baseUrl;
  }
}

function goToFormSettings(formSlug: string) {
  router.push({
    name: 'form-settings',
    params: { orgSlug: props.orgSlug, formSlug },
    state: buildReturnState(route),
  });
}

function openEmbedDialog(calendarForm: CalendarFormResponseDto) {
  selectedFormForEmbed.value = calendarForm;
  embedDialogOpen.value = true;
}
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between gap-4">
      <Input
        :model-value="props.searchValue"
        :placeholder="t('calendars.settings.formsManager.searchPlaceholder')"
        class="max-w-sm"
        @update:model-value="(value) => emit('update:searchValue', String(value))"
      />
      <TooltipProvider v-if="!canManageForms">
        <Tooltip>
          <TooltipTrigger as-child>
            <span>
              <Button disabled>
                <FileText class="mr-2 h-4 w-4" />
                {{ t('calendars.settings.formsManager.attachForm') }}
              </Button>
            </span>
          </TooltipTrigger>
          <TooltipContent>
            <p>{{ t('common.permissions.noEditPermission') }}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <Button
        v-else
        @click="emit('attachForm')"
      >
        <FileText class="mr-2 h-4 w-4" />
        {{ t('calendars.settings.formsManager.attachForm') }}
      </Button>
    </div>

    <div
      v-if="props.isLoading"
      class="space-y-3"
    >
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
          <TableRow
            v-for="headerGroup in table.getHeaderGroups()"
            :key="headerGroup.id"
          >
            <TableHead
              v-for="header in headerGroup.headers"
              :key="header.id"
              :class="header.column.id === 'actions' ? 'w-12.5' : ''"
            >
              <FlexRender
                v-if="!header.isPlaceholder"
                :render="header.column.columnDef.header"
                :props="header.getContext()"
              />
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <template v-if="table.getRowModel().rows.length">
            <TableRow
              v-for="row in table.getRowModel().rows"
              :key="row.id"
            >
              <TableCell>
                <div class="flex items-center gap-3">
                  <Avatar class="h-8 w-8 shrink-0">
                    <AvatarImage :src="row.original.form.faviconUrl ?? ''" />
                    <AvatarFallback class="bg-muted">
                      <FileText class="text-muted-foreground h-4 w-4" />
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div class="flex items-center gap-1">
                      <span class="font-medium">{{ row.original.form.name }}</span>
                      <template v-if="row.original.isActive && healthyInstances.length > 0">
                        <DropdownMenu v-if="healthyInstances.length > 1">
                          <DropdownMenuTrigger as-child>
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
                                @click="openBookingLink(row.original.slug, inst)"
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
                                @click="openBookingLink(row.original.slug, inst)"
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
                          @click="openBookingLink(row.original.slug, healthyInstances[0])"
                        >
                          <ExternalLink class="h-3.5 w-3.5" />
                        </Button>
                      </template>
                    </div>
                    <div
                      v-if="row.original.form.description"
                      class="text-muted-foreground text-sm"
                    >
                      {{ row.original.form.description }}
                    </div>
                  </div>
                </div>
              </TableCell>

              <TableCell>
                <code class="bg-muted rounded px-2 py-1 text-sm">{{ row.original.slug }}</code>
              </TableCell>

              <TableCell>
                <Badge
                  v-if="row.original.isActive"
                  variant="secondary"
                  class="border-green-500/50 bg-green-500/10 text-green-600"
                >
                  {{ t('calendars.settings.formsManager.active') }}
                </Badge>
                <Badge
                  v-else
                  variant="secondary"
                  class="border-gray-500/50 bg-gray-500/10 text-gray-600"
                >
                  {{ t('calendars.settings.formsManager.inactive') }}
                </Badge>
                <TooltipProvider v-if="row.original.isPromoted">
                  <Tooltip>
                    <TooltipTrigger as-child>
                      <Badge
                        variant="secondary"
                        class="ml-1 border-blue-500/50 bg-blue-500/10 text-blue-600"
                      >
                        <Megaphone class="mr-1 h-3 w-3" />
                        {{ t('calendars.settings.formsManager.promoted') }}
                      </Badge>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{{ t('calendars.settings.formsManager.promotedHint') }}</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </TableCell>

              <TableCell>
                <Badge
                  v-if="row.original.confirmationRequired"
                  variant="secondary"
                  class="border-amber-500/50 bg-amber-500/10 text-amber-600"
                >
                  {{ t('calendars.settings.formsManager.confirmationRequired') }}
                </Badge>
                <Badge
                  v-else
                  variant="secondary"
                  class="border-gray-500/50 bg-gray-500/10 text-gray-600"
                >
                  {{ t('calendars.settings.formsManager.confirmationOptional') }}
                </Badge>
              </TableCell>

              <TableCell class="text-right">
                <DropdownMenu v-if="canManageForms">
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
                    <DropdownMenuItem @click="handleEditClick(row.original)">
                      <Pencil class="mr-2 h-4 w-4" />
                      {{ t('calendars.settings.formsManager.editForm') }}
                    </DropdownMenuItem>
                    <DropdownMenuItem @click="goToFormSettings(row.original.form.slug)">
                      <ClipboardList class="mr-2 h-4 w-4" />
                      {{ t('calendars.settings.formsManager.goToFormSettings') }}
                    </DropdownMenuItem>
                    <DropdownMenuItem @click="openPresetsSheet(row.original)">
                      <Link class="mr-2 h-4 w-4" />
                      {{ t('calendars.settings.formsManager.managePresets') }}
                    </DropdownMenuItem>
                    <DropdownMenuItem @click="openEmbedDialog(row.original)">
                      <Code class="mr-2 h-4 w-4" />
                      {{ t('calendars.settings.formsManager.getEmbedCode') }}
                    </DropdownMenuItem>
                    <DropdownMenuItem @click="handleToggleActive(row.original)">
                      <Power class="mr-2 h-4 w-4" />
                      {{ t('calendars.settings.formsManager.toggleActive') }}
                    </DropdownMenuItem>
                    <DropdownMenuItem @click="handleTogglePromoted(row.original)">
                      <Megaphone class="mr-2 h-4 w-4" />
                      {{
                        row.original.isPromoted
                          ? t('calendars.settings.formsManager.unpromote')
                          : t('calendars.settings.formsManager.promote')
                      }}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      class="text-destructive focus:text-destructive"
                      @click="handleDetachClick(row.original)"
                    >
                      <Unlink class="mr-2 h-4 w-4" />
                      {{ t('calendars.settings.formsManager.detachForm') }}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          </template>
          <TableRow v-else>
            <TableCell
              :colspan="5"
              class="h-24 text-center"
            >
              <div class="text-muted-foreground space-y-1">
                <p>{{ t('calendars.settings.formsManager.empty') }}</p>
                <p class="text-sm">
                  {{ t('calendars.settings.formsManager.emptyDescription') }}
                </p>
              </div>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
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
            <SelectItem value="5">
              5
            </SelectItem>
            <SelectItem value="10">
              10
            </SelectItem>
            <SelectItem value="20">
              20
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

    <BookingLinkPresetsSheet
      v-model:open="presetsSheetOpen"
      :calendar-form="selectedFormForPresets"
      :organization-id="props.organizationId ?? ''"
      :calendar-id="props.calendarId ?? ''"
      :org-slug="props.orgSlug"
      :calendar-slug="props.calendarSlug"
    />

    <EmbedEditorDialog
      v-model:open="embedDialogOpen"
      :org-slug="props.orgSlug"
      :calendar-slug="props.calendarSlug"
      :calendar-form-slug="selectedFormForEmbed?.slug ?? ''"
      :booking-instances="globalInstances"
    />

    <AlertDialog v-model:open="showDetachDialog">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {{ t('calendars.settings.formsManager.detachConfirmTitle') }}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {{
              t('calendars.settings.formsManager.detachConfirmDescription', {
                name: formToDetach?.form.name,
              })
            }}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{{ t('common.actions.cancel') }}</AlertDialogCancel>
          <AlertDialogAction
            class="bg-destructive hover:bg-destructive/90 text-white"
            @click="confirmDetach"
          >
            {{ t('calendars.settings.formsManager.detachForm') }}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
