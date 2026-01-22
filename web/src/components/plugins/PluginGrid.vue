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
import PluginCard from './PluginCard.vue';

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
  'update:searchValue': [value: string];
  filterChange: [filters: Partial<PluginFilters>];
}>();

const localSearchValue = ref(props.searchValue ?? '');
const statusFilter = ref<string>(props.filters?.status ?? 'all');
const installFilter = ref<string>(props.filters?.installation ?? 'all');

const showUninstallDialog = ref(false);
const pluginToUninstall = ref<PluginListItemDto | null>(null);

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
    plugins = plugins.filter((p) => p.isEnabled);
  } else if (installFilter.value === 'not-installed') {
    plugins = plugins.filter((p) => !p.isEnabled);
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

function handleUninstallClick(plugin: PluginListItemDto) {
  pluginToUninstall.value = plugin;
  showUninstallDialog.value = true;
}

function confirmUninstall() {
  if (pluginToUninstall.value) {
    emit('uninstall', pluginToUninstall.value.manifest.id);
  }
  showUninstallDialog.value = false;
  pluginToUninstall.value = null;
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-center gap-3">
      <div class="relative min-w-48 flex-1">
        <Search class="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
        <Input
          :model-value="localSearchValue"
          :placeholder="t('organizations.settings.pluginsManager.searchPlaceholder')"
          class="pl-9"
          @update:model-value="handleSearchInput"
        />
      </div>

      <Select :model-value="statusFilter" @update:model-value="handleStatusChange">
        <SelectTrigger class="w-36">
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

      <Select :model-value="installFilter" @update:model-value="handleInstallChange">
        <SelectTrigger class="w-40">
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

    <div v-if="props.isLoading" class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      <Skeleton v-for="i in 6" :key="i" class="h-48 rounded-lg" />
    </div>

    <div
      v-else-if="filteredPlugins.length === 0"
      class="flex flex-col items-center justify-center rounded-lg border border-dashed py-16"
    >
      <Puzzle class="text-muted-foreground mb-4 h-12 w-12" />
      <p class="text-muted-foreground text-lg font-medium">
        {{ t('organizations.settings.pluginsManager.empty.title') }}
      </p>
      <p class="text-muted-foreground mt-1 text-sm">
        {{
          hasActiveFilters
            ? t('organizations.settings.pluginsManager.empty.noResults')
            : t('organizations.settings.pluginsManager.empty.description')
        }}
      </p>
    </div>

    <div v-else class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      <PluginCard
        v-for="plugin in filteredPlugins"
        :key="plugin.manifest.id"
        :plugin="plugin"
        :context="context"
        :is-loading="props.isLoading"
        :show-config-button="showConfigButton"
        :can-manage="props.canManage"
        @install="handleInstall"
        @uninstall="handleUninstallClick(plugin)"
        @configure="handleConfigure"
      />
    </div>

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
