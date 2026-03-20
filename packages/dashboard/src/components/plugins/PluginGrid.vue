<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { Search, Puzzle } from 'lucide-vue-next';
import type { PluginListItemDto, PluginContext } from '@/types';

import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import PluginCard from './PluginCard.vue';
import PluginDetailDialog from './PluginDetailDialog.vue';

const { t } = useI18n();

export interface PluginFilters {
  status?: 'all' | 'active' | 'inactive';
  installation?: 'all' | 'installed' | 'not-installed';
}

const props = defineProps<{
  plugins: PluginListItemDto[];
  context?: PluginContext;
  isLoading?: boolean;
  searchValue?: string;
  filters?: PluginFilters;
  showConfigButton?: boolean;
  canManage?: boolean;
}>();

const emit = defineEmits<{
  install: [pluginId: string];
  uninstall: [pluginId: string];
  configure: [pluginId: string];
  toggle: [pluginId: string];
  'update:searchValue': [value: string];
  filterChange: [filters: Partial<PluginFilters>];
}>();

const localSearchValue = ref(props.searchValue ?? '');
const statusFilter = ref<string>(props.filters?.status ?? 'all');
const installFilter = ref<string>(props.filters?.installation ?? 'all');

const showUninstallDialog = ref(false);
const pluginToUninstall = ref<PluginListItemDto | null>(null);

const showDetailDialog = ref(false);
const pluginToView = ref<PluginListItemDto | null>(null);

watch(
  () => props.searchValue,
  (newValue) => {
    if (newValue !== undefined) {
      localSearchValue.value = newValue;
    }
  },
);

watch(
  () => props.filters,
  (newFilters) => {
    if (newFilters) {
      statusFilter.value = newFilters.status ?? 'all';
      installFilter.value = newFilters.installation ?? 'all';
    }
  },
);

const filteredPlugins = computed(() => {
  let plugins = props.plugins;

  if (localSearchValue.value) {
    const query = localSearchValue.value.toLowerCase();
    plugins = plugins.filter(
      (p) =>
        p.manifest.name.toLowerCase().includes(query) ||
        p.manifest.description?.toLowerCase().includes(query),
    );
  }

  if (statusFilter.value === 'active') {
    plugins = plugins.filter((p) => p.isProvisioned);
  } else if (statusFilter.value === 'inactive') {
    plugins = plugins.filter((p) => !p.isProvisioned);
  }

  if (installFilter.value === 'installed') {
    plugins = plugins.filter((p) => p.config !== undefined);
  } else if (installFilter.value === 'not-installed') {
    plugins = plugins.filter((p) => p.config === undefined);
  }

  return plugins;
});

const hasActiveFilters = computed(() => {
  return (
    localSearchValue.value !== '' || statusFilter.value !== 'all' || installFilter.value !== 'all'
  );
});

function handleSearchInput(value: string | number) {
  localSearchValue.value = String(value);
  emit('update:searchValue', String(value));
}

function handleStatusChange(
  value: string | number | bigint | boolean | Record<string, unknown> | null,
) {
  statusFilter.value = String(value);
  emit('filterChange', { status: value as PluginFilters['status'] });
}

function handleInstallChange(
  value: string | number | bigint | boolean | Record<string, unknown> | null,
) {
  installFilter.value = String(value);
  emit('filterChange', { installation: value as PluginFilters['installation'] });
}

function handleInstall(pluginId: string) {
  emit('install', pluginId);
}

function handleConfigure(pluginId: string) {
  emit('configure', pluginId);
}

function handleToggle(pluginId: string) {
  emit('toggle', pluginId);
}

function handleUninstallClick(pluginId: string) {
  const plugin = props.plugins.find((p) => p.manifest.id === pluginId);
  if (plugin) {
    pluginToUninstall.value = plugin;
    showUninstallDialog.value = true;
  }
}

function confirmUninstall() {
  if (pluginToUninstall.value) {
    emit('uninstall', pluginToUninstall.value.manifest.id);
  }
  showUninstallDialog.value = false;
  pluginToUninstall.value = null;
}

function handleDetailClick(pluginId: string) {
  const plugin = props.plugins.find((p) => p.manifest.id === pluginId);
  if (plugin) {
    pluginToView.value = plugin;
    showDetailDialog.value = true;
  }
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <div class="relative w-full sm:min-w-48 sm:flex-1">
        <Search class="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
        <Input
          :model-value="localSearchValue"
          :placeholder="t('organizations.settings.pluginsManager.searchPlaceholder')"
          class="pl-9"
          @update:model-value="handleSearchInput"
        />
      </div>

      <div class="flex gap-3">
        <Select
          :model-value="statusFilter"
          @update:model-value="handleStatusChange"
        >
          <SelectTrigger class="w-full sm:w-36">
            <SelectValue :placeholder="t('organizations.settings.pluginsManager.filters.status')" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">
              {{ t('organizations.settings.pluginsManager.filters.allStatuses') }}
            </SelectItem>
            <SelectItem value="active">
              {{ t('organizations.settings.pluginsManager.filters.active') }}
            </SelectItem>
            <SelectItem value="inactive">
              {{ t('organizations.settings.pluginsManager.filters.inactive') }}
            </SelectItem>
          </SelectContent>
        </Select>

        <Select
          :model-value="installFilter"
          @update:model-value="handleInstallChange"
        >
          <SelectTrigger class="w-full sm:w-40">
            <SelectValue
              :placeholder="t('organizations.settings.pluginsManager.filters.installation')"
            />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">
              {{ t('organizations.settings.pluginsManager.filters.allInstallation') }}
            </SelectItem>
            <SelectItem value="installed">
              {{ t('organizations.settings.pluginsManager.filters.installed') }}
            </SelectItem>
            <SelectItem value="not-installed">
              {{ t('organizations.settings.pluginsManager.filters.notInstalled') }}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>

    <div
      v-if="props.isLoading"
      class="space-y-2"
    >
      <div
        v-for="i in 4"
        :key="i"
        class="flex items-center gap-4 rounded-lg border p-4"
      >
        <Skeleton class="h-10 w-10 shrink-0 rounded-lg" />
        <div class="min-w-0 flex-1 space-y-2">
          <div class="flex items-center gap-2">
            <Skeleton class="h-4 w-32" />
            <Skeleton class="h-5 w-16 rounded-full" />
          </div>
          <Skeleton class="h-3.5 w-3/4" />
          <Skeleton class="h-3 w-24" />
        </div>
        <Skeleton class="h-8 w-8 shrink-0 rounded-md" />
      </div>
    </div>

    <Empty
      v-else-if="filteredPlugins.length === 0"
      class="py-16"
    >
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Puzzle class="h-5 w-5" />
        </EmptyMedia>
        <EmptyTitle>
          {{ t('organizations.settings.pluginsManager.empty.title') }}
        </EmptyTitle>
        <EmptyDescription>
          {{
            hasActiveFilters
              ? t('organizations.settings.pluginsManager.empty.noResults')
              : t('organizations.settings.pluginsManager.empty.description')
          }}
        </EmptyDescription>
      </EmptyHeader>
    </Empty>

    <div
      v-else
      class="space-y-2"
    >
      <PluginCard
        v-for="plugin in filteredPlugins"
        :key="plugin.manifest.id"
        :plugin="plugin"
        :context="context"
        :is-loading="props.isLoading"
        :show-config-button="showConfigButton"
        :can-manage="props.canManage"
        @install="handleInstall"
        @uninstall="handleUninstallClick"
        @configure="handleConfigure"
        @detail="handleDetailClick"
        @toggle="handleToggle"
      />
    </div>

    <PluginDetailDialog
      :plugin="pluginToView"
      :open="showDetailDialog"
      :context="context"
      :show-config-button="showConfigButton"
      :can-manage="props.canManage"
      :is-loading="props.isLoading"
      @update:open="showDetailDialog = $event"
      @install="handleInstall"
      @uninstall="handleUninstallClick"
      @configure="handleConfigure"
      @toggle="handleToggle"
    />

    <AlertDialog v-model:open="showUninstallDialog">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {{ t('organizations.settings.pluginsManager.uninstallConfirmTitle') }}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {{
              t('organizations.settings.pluginsManager.uninstallConfirmDescription', {
                name: pluginToUninstall?.manifest.name,
              })
            }}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{{ t('common.actions.cancel') }}</AlertDialogCancel>
          <AlertDialogAction
            class="bg-destructive hover:bg-destructive/90 text-white"
            @click="confirmUninstall"
          >
            {{ t('organizations.settings.pluginsManager.uninstall') }}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
