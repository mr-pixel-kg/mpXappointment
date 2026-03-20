<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import type { ColumnDef } from '@tanstack/vue-table';
import { FlexRender, getCoreRowModel, useVueTable } from '@tanstack/vue-table';
import { MoreHorizontal, Plus, Copy, Pencil, ShieldOff, Trash2, Link } from 'lucide-vue-next';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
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
import { CreateBookingLinkPresetDialog } from '@/components/calendars/settings';
import { EditBookingLinkPresetDialog } from '@/components/calendars/settings';
import { useBookingLinkPresets } from '@/composables/useBookingLinkPresets';
import { useBookingInstances } from '@/composables/useBookingInstances';
import { formsApi } from '@/api/forms.api';
import type {
  CalendarFormResponseDto,
  BookingLinkPresetResponseDto,
  CreateBookingLinkPresetDto,
  UpdateBookingLinkPresetDto,
  FormField,
  FormStep,
} from '@/types';

const { t } = useI18n();

const props = defineProps<{
  open: boolean;
  calendarForm: CalendarFormResponseDto | null;
  organizationId: string;
  calendarId: string;
  orgSlug: string;
  calendarSlug: string;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
}>();

const organizationIdRef = computed(() => props.organizationId);
const { healthyInstances, fetchInstances } = useBookingInstances(organizationIdRef);

const fieldLabels = ref<Record<string, string>>({});

async function loadFieldLabels() {
  if (!props.organizationId || !props.calendarForm?.form.id) return;
  try {
    const result = await formsApi.getSchema(props.organizationId, props.calendarForm.form.id);
    if (result.schema) {
      const schema = result.schema as { steps?: FormStep[] };
      const labels: Record<string, string> = {};
      if (schema.steps && Array.isArray(schema.steps)) {
        for (const step of schema.steps) {
          if (step.fields && Array.isArray(step.fields)) {
            for (const field of step.fields as FormField[]) {
              labels[field.id] = field.label;
            }
          }
        }
      }
      fieldLabels.value = labels;
    }
  } catch {
    fieldLabels.value = {};
  }
}

const {
  presets,
  presetsMeta,
  presetsQuery,
  searchInput,
  isLoading,
  createLoading,
  updateLoading,
  revokeLoading,
  deleteLoading,
  fetchPresets,
  setPage,
  setPageSize,
  reset,
  handleCreate,
  handleUpdate,
  handleRevoke,
  handleDelete,
} = useBookingLinkPresets();

const createDialogOpen = ref(false);
const editDialogOpen = ref(false);
const revokeDialogOpen = ref(false);
const deleteDialogOpen = ref(false);
const selectedPreset = ref<BookingLinkPresetResponseDto | null>(null);

watch(
  () => props.open,
  (open) => {
    if (open && props.calendarForm) {
      reset();
      void fetchInstances();
      void loadFieldLabels();
    }
  },
);

watch(presetsQuery, () => {
  if (props.open && props.calendarForm) {
    void fetchPresets(props.organizationId, props.calendarId, props.calendarForm.id);
  }
});

function getPresetStatus(
  preset: BookingLinkPresetResponseDto,
): 'active' | 'revoked' | 'expired' | 'exhausted' {
  if (preset.isRevoked) return 'revoked';
  if (preset.expiresAt && new Date(preset.expiresAt) < new Date()) return 'expired';
  if (preset.maxUses !== null && preset.useCount >= preset.maxUses) return 'exhausted';
  return 'active';
}

const statusBadgeConfig: Record<string, { class: string; labelKey: string }> = {
  active: {
    class: 'border-green-500/50 bg-green-500/10 text-green-600',
    labelKey: 'calendars.settings.presetsSheet.active',
  },
  revoked: {
    class: 'border-red-500/50 bg-red-500/10 text-red-600',
    labelKey: 'calendars.settings.presetsSheet.revoked',
  },
  expired: {
    class: 'border-gray-500/50 bg-gray-500/10 text-gray-600',
    labelKey: 'calendars.settings.presetsSheet.expired',
  },
  exhausted: {
    class: 'border-amber-500/50 bg-amber-500/10 text-amber-600',
    labelKey: 'calendars.settings.presetsSheet.exhausted',
  },
};

const columns: ColumnDef<BookingLinkPresetResponseDto>[] = [
  {
    id: 'label',
    accessorKey: 'label',
    header: () => t('calendars.settings.presetsSheet.label'),
  },
  {
    id: 'status',
    header: () => t('calendars.settings.presetsSheet.status'),
  },
  {
    id: 'uses',
    header: () => t('calendars.settings.presetsSheet.uses'),
  },
  {
    id: 'expires',
    header: () => t('calendars.settings.presetsSheet.expires'),
  },
  {
    id: 'actions',
    header: '',
  },
];

const table = useVueTable({
  get data() {
    return presets.value;
  },
  columns,
  getCoreRowModel: getCoreRowModel(),
  manualPagination: true,
  get pageCount() {
    return presetsMeta.value?.totalPages ?? 0;
  },
});

const currentPage = computed(() => presetsMeta.value?.currentPage ?? 1);
const totalPages = computed(() => presetsMeta.value?.totalPages ?? 1);
const pageSize = computed(() => presetsMeta.value?.itemsPerPage ?? 10);
const canPreviousPage = computed(() => currentPage.value > 1);
const canNextPage = computed(() => currentPage.value < totalPages.value);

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

function formatUsage(preset: BookingLinkPresetResponseDto): string {
  if (preset.maxUses === null) {
    return `${preset.useCount} / ${t('calendars.settings.presetsSheet.unlimited')}`;
  }
  return `${preset.useCount} / ${preset.maxUses}`;
}

function formatExpiry(preset: BookingLinkPresetResponseDto): string {
  if (!preset.expiresAt) return t('calendars.settings.presetsSheet.noExpiry');
  return new Date(preset.expiresAt).toLocaleDateString(undefined, { dateStyle: 'medium' });
}

async function copyBookingLink(preset: BookingLinkPresetResponseDto) {
  const instance = healthyInstances.value[0];
  if (!instance || !props.calendarForm) return;

  const baseUrl = instance.baseUrl.replace(/\/+$/, '');
  const url =
    instance.organizationSlug === null
      ? `${baseUrl}/${props.orgSlug}/${props.calendarSlug}/${props.calendarForm.slug}?preset=${preset.token}`
      : `${baseUrl}/${props.calendarSlug}/${props.calendarForm.slug}?preset=${preset.token}`;

  await navigator.clipboard.writeText(url);
  toast.success(t('calendars.settings.presetsSheet.linkCopied'));
}

function openEditDialog(preset: BookingLinkPresetResponseDto) {
  selectedPreset.value = preset;
  editDialogOpen.value = true;
}

function openRevokeDialog(preset: BookingLinkPresetResponseDto) {
  selectedPreset.value = preset;
  revokeDialogOpen.value = true;
}

function openDeleteDialog(preset: BookingLinkPresetResponseDto) {
  selectedPreset.value = preset;
  deleteDialogOpen.value = true;
}

async function onCreateSubmit(dto: CreateBookingLinkPresetDto) {
  if (!props.calendarForm) return;
  const success = await handleCreate(
    props.organizationId,
    props.calendarId,
    props.calendarForm.id,
    dto,
  );
  if (success) {
    createDialogOpen.value = false;
  }
}

async function onEditSubmit(presetId: string, dto: UpdateBookingLinkPresetDto) {
  if (!props.calendarForm) return;
  const success = await handleUpdate(
    props.organizationId,
    props.calendarId,
    props.calendarForm.id,
    presetId,
    dto,
  );
  if (success) {
    editDialogOpen.value = false;
    selectedPreset.value = null;
  }
}

async function confirmRevoke() {
  if (!selectedPreset.value || !props.calendarForm) return;
  await handleRevoke(
    props.organizationId,
    props.calendarId,
    props.calendarForm.id,
    selectedPreset.value.id,
  );
  revokeDialogOpen.value = false;
  selectedPreset.value = null;
}

async function confirmDelete() {
  if (!selectedPreset.value || !props.calendarForm) return;
  await handleDelete(
    props.organizationId,
    props.calendarId,
    props.calendarForm.id,
    selectedPreset.value.id,
  );
  deleteDialogOpen.value = false;
  selectedPreset.value = null;
}
</script>

<template>
  <Sheet
    :open="open"
    @update:open="(value) => emit('update:open', value)"
  >
    <SheetContent
      side="right"
      class="flex w-full flex-col overflow-y-auto sm:max-w-2xl"
    >
      <SheetHeader>
        <SheetTitle>{{ t('calendars.settings.presetsSheet.title') }}</SheetTitle>
        <SheetDescription>
          {{
            t('calendars.settings.presetsSheet.description', {
              formName: calendarForm?.form.name ?? '',
            })
          }}
        </SheetDescription>
      </SheetHeader>

      <div class="flex-1 space-y-4 px-4">
        <div class="flex items-center justify-between gap-4">
          <Input
            :model-value="searchInput"
            :placeholder="t('calendars.settings.presetsSheet.searchPlaceholder')"
            class="max-w-sm"
            @update:model-value="(v) => (searchInput = String(v))"
          />
          <Button
            size="sm"
            @click="createDialogOpen = true"
          >
            <Plus class="mr-2 h-4 w-4" />
            {{ t('calendars.settings.presetsSheet.createPreset') }}
          </Button>
        </div>

        <div
          v-if="isLoading"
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
                    <div>
                      <div class="font-medium">
                        {{ row.original.label }}
                      </div>
                      <div
                        v-if="row.original.description"
                        class="text-muted-foreground text-sm"
                      >
                        {{ row.original.description }}
                      </div>
                    </div>
                  </TableCell>

                  <TableCell>
                    <Badge
                      variant="secondary"
                      :class="statusBadgeConfig[getPresetStatus(row.original)].class"
                    >
                      {{ t(statusBadgeConfig[getPresetStatus(row.original)].labelKey) }}
                    </Badge>
                  </TableCell>

                  <TableCell>
                    <span class="text-sm">{{ formatUsage(row.original) }}</span>
                  </TableCell>

                  <TableCell>
                    <span class="text-muted-foreground text-sm">
                      {{ formatExpiry(row.original) }}
                    </span>
                  </TableCell>

                  <TableCell class="text-right">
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
                        <DropdownMenuItem
                          :disabled="healthyInstances.length === 0"
                          @click="copyBookingLink(row.original)"
                        >
                          <Copy class="mr-2 h-4 w-4" />
                          {{ t('calendars.settings.presetsSheet.copyLink') }}
                        </DropdownMenuItem>
                        <DropdownMenuItem @click="openEditDialog(row.original)">
                          <Pencil class="mr-2 h-4 w-4" />
                          {{ t('calendars.settings.presetsSheet.editPreset') }}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          v-if="getPresetStatus(row.original) === 'active'"
                          class="text-destructive focus:text-destructive"
                          @click="openRevokeDialog(row.original)"
                        >
                          <ShieldOff class="mr-2 h-4 w-4" />
                          {{ t('calendars.settings.presetsSheet.revokePreset') }}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          class="text-destructive focus:text-destructive"
                          @click="openDeleteDialog(row.original)"
                        >
                          <Trash2 class="mr-2 h-4 w-4" />
                          {{ t('calendars.settings.presetsSheet.deletePreset') }}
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
                    <Link class="mx-auto h-8 w-8 opacity-50" />
                    <p>{{ t('calendars.settings.presetsSheet.empty') }}</p>
                    <p class="text-sm">
                      {{ t('calendars.settings.presetsSheet.emptyDescription') }}
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>

        <div
          v-if="presets.length > 0"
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
        </div>
      </div>
    </SheetContent>
  </Sheet>

  <CreateBookingLinkPresetDialog
    v-model:open="createDialogOpen"
    :is-loading="createLoading"
    :organization-id="organizationId"
    :form-id="calendarForm?.form.id ?? ''"
    @submit="onCreateSubmit"
  />

  <EditBookingLinkPresetDialog
    v-model:open="editDialogOpen"
    :preset="selectedPreset"
    :is-loading="updateLoading"
    :field-labels="fieldLabels"
    @submit="onEditSubmit"
  />

  <AlertDialog v-model:open="revokeDialogOpen">
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>
          {{ t('calendars.settings.presetsSheet.revokeConfirmTitle') }}
        </AlertDialogTitle>
        <AlertDialogDescription>
          {{
            t('calendars.settings.presetsSheet.revokeConfirmDescription', {
              label: selectedPreset?.label,
            })
          }}
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel :disabled="revokeLoading">
          {{ t('common.actions.cancel') }}
        </AlertDialogCancel>
        <AlertDialogAction
          class="bg-destructive hover:bg-destructive/90 text-white"
          :disabled="revokeLoading"
          @click="confirmRevoke"
        >
          {{ t('calendars.settings.presetsSheet.revokePreset') }}
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>

  <AlertDialog v-model:open="deleteDialogOpen">
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>
          {{ t('calendars.settings.presetsSheet.deleteConfirmTitle') }}
        </AlertDialogTitle>
        <AlertDialogDescription>
          {{
            t('calendars.settings.presetsSheet.deleteConfirmDescription', {
              label: selectedPreset?.label,
            })
          }}
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel :disabled="deleteLoading">
          {{ t('common.actions.cancel') }}
        </AlertDialogCancel>
        <AlertDialogAction
          class="bg-destructive hover:bg-destructive/90 text-white"
          :disabled="deleteLoading"
          @click="confirmDelete"
        >
          {{ t('calendars.settings.presetsSheet.deletePreset') }}
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
