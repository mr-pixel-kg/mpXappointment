<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { AlertTriangle, Plus, Trash2 } from 'lucide-vue-next';
import type { CreateSlugRedirectDto, PaginationMeta, SlugRedirectResponseDto } from '@/types';
import { redirectsApi } from '@/api/redirects.api';
import { getApiErrorMessage } from '@/utils/error';
import { formatRelativeTime } from '@/utils/formatRelativeTime';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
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
import AddRedirectDialog from './AddRedirectDialog.vue';

const props = defineProps<{
  organizationId: string;
  organizationSlug: string;
  calendar?: { id: string; slug: string } | null;
}>();

const { t } = useI18n();

const redirects = ref<SlugRedirectResponseDto[]>([]);
const meta = ref<PaginationMeta | null>(null);
const page = ref(1);
const isLoading = ref(false);
const isSaving = ref(false);
const showAddDialog = ref(false);
const redirectToDelete = ref<SlugRedirectResponseDto | null>(null);

const currentPage = computed(() => meta.value?.currentPage ?? 1);
const totalPages = computed(() => meta.value?.totalPages ?? 1);
const canPreviousPage = computed(() => currentPage.value > 1);
const canNextPage = computed(() => currentPage.value < totalPages.value);

async function fetchRedirects() {
  isLoading.value = true;
  try {
    const response = await redirectsApi.findAll({
      organizationId: props.organizationId,
      calendarId: props.calendar?.id,
      page: page.value,
      limit: 5,
    });
    redirects.value = response.items;
    meta.value = response.meta;
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('admin.redirects.messages.loadError')));
  } finally {
    isLoading.value = false;
  }
}

async function handleCreate(payload: CreateSlugRedirectDto) {
  isSaving.value = true;
  try {
    await redirectsApi.create(payload);
    toast.success(t('admin.redirects.messages.created'));
    showAddDialog.value = false;
    if (page.value === 1) {
      await fetchRedirects();
    } else {
      page.value = 1;
    }
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('admin.redirects.messages.createError')));
  } finally {
    isSaving.value = false;
  }
}

async function handleToggle(redirect: SlugRedirectResponseDto, isActive: boolean) {
  const previous = redirect.isActive;
  redirect.isActive = isActive;
  try {
    await redirectsApi.update(redirect.id, { isActive });
  } catch (error) {
    redirect.isActive = previous;
    toast.error(getApiErrorMessage(error, t('admin.redirects.messages.updateError')));
  }
}

async function confirmDelete() {
  const redirect = redirectToDelete.value;
  redirectToDelete.value = null;
  if (!redirect) return;
  try {
    await redirectsApi.remove(redirect.id);
    toast.success(t('admin.redirects.messages.deleted'));
    if (redirects.value.length === 1 && page.value > 1) {
      page.value -= 1;
    } else {
      await fetchRedirects();
    }
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('admin.redirects.messages.deleteError')));
  }
}

watch(page, fetchRedirects);
onMounted(fetchRedirects);
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ t('admin.redirects.title') }}</CardTitle>
      <CardDescription>{{ t('admin.redirects.description') }}</CardDescription>
      <CardAction>
        <Button
          variant="outline"
          size="sm"
          @click="showAddDialog = true"
        >
          <Plus />
          {{ t('admin.redirects.add') }}
        </Button>
      </CardAction>
    </CardHeader>
    <CardContent>
      <div
        v-if="isLoading && !redirects.length"
        class="flex flex-col gap-3"
      >
        <Skeleton class="h-12 w-full" />
        <Skeleton class="h-12 w-full" />
      </div>

      <template v-else>
        <div class="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{{ t('admin.redirects.columns.source') }}</TableHead>
                <TableHead>{{ t('admin.redirects.columns.target') }}</TableHead>
                <TableHead>{{ t('admin.redirects.columns.type') }}</TableHead>
                <TableHead>{{ t('admin.redirects.columns.origin') }}</TableHead>
                <TableHead>{{ t('admin.redirects.columns.hits') }}</TableHead>
                <TableHead>{{ t('admin.redirects.columns.active') }}</TableHead>
                <TableHead class="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              <template v-if="redirects.length">
                <TableRow
                  v-for="redirect in redirects"
                  :key="redirect.id"
                  :class="!redirect.isActive && 'opacity-60'"
                >
                  <TableCell>
                    <div class="flex items-center gap-2">
                      <span class="font-mono text-xs">{{ redirect.sourcePath }}</span>
                      <Tooltip v-if="redirect.isShadowed">
                        <TooltipTrigger as-child>
                          <AlertTriangle class="size-3.5 shrink-0 text-amber-500" />
                        </TooltipTrigger>
                        <TooltipContent class="max-w-xs">
                          {{ t('admin.redirects.shadowed') }}
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </TableCell>
                  <TableCell class="font-mono text-xs">
                    {{ redirect.targetPath }}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">
                      {{ t(`admin.redirects.types.${redirect.target.type}`) }}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {{ t(`admin.redirects.origins.${redirect.origin}`) }}
                    </Badge>
                  </TableCell>
                  <TableCell class="text-muted-foreground text-sm whitespace-nowrap">
                    <span class="tabular-nums">{{ redirect.hitCount }}</span>
                    <span
                      v-if="redirect.lastHitAt"
                      class="ml-2"
                    >
                      {{ formatRelativeTime(redirect.lastHitAt) }}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Switch
                      :model-value="redirect.isActive"
                      :aria-label="t('admin.redirects.columns.active')"
                      @update:model-value="(value: boolean) => handleToggle(redirect, value)"
                    />
                  </TableCell>
                  <TableCell class="text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      class="text-muted-foreground hover:text-destructive h-8 w-8"
                      @click="redirectToDelete = redirect"
                    >
                      <Trash2 />
                      <span class="sr-only">{{ t('admin.redirects.delete') }}</span>
                    </Button>
                  </TableCell>
                </TableRow>
              </template>
              <TableRow v-else>
                <TableCell
                  colspan="7"
                  class="text-muted-foreground h-24 text-center"
                >
                  {{ t('admin.redirects.empty') }}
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
              @click="page = currentPage - 1"
            >
              {{ t('common.actions.previous') }}
            </Button>
            <Button
              variant="outline"
              size="sm"
              :disabled="!canNextPage || isLoading"
              @click="page = currentPage + 1"
            >
              {{ t('common.actions.next') }}
            </Button>
          </div>
        </div>
      </template>
    </CardContent>

    <AddRedirectDialog
      v-model:open="showAddDialog"
      :organization-id="props.organizationId"
      :organization-slug="props.organizationSlug"
      :calendar="props.calendar"
      :is-loading="isSaving"
      @submit="handleCreate"
    />

    <AlertDialog
      :open="!!redirectToDelete"
      @update:open="(open) => !open && (redirectToDelete = null)"
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{{ t('admin.redirects.deleteTitle') }}</AlertDialogTitle>
          <AlertDialogDescription>
            {{ t('admin.redirects.deleteDescription', { path: redirectToDelete?.sourcePath }) }}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{{ t('common.actions.cancel') }}</AlertDialogCancel>
          <AlertDialogAction
            class="bg-destructive hover:bg-destructive/90 text-white"
            @click="confirmDelete"
          >
            {{ t('admin.redirects.delete') }}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </Card>
</template>
