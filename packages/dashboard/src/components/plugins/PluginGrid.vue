<script setup lang="ts">
import { ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Search, Puzzle } from 'lucide-vue-next';
import type { PluginListItemDto, PluginContext } from '@/types';

import { Button } from '@/components/ui/button';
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
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import PluginCard from './PluginCard.vue';
import PluginDetailDialog from './PluginDetailDialog.vue';

const { t } = useI18n();

type PluginFilter = 'all' | 'installed' | 'available' | 'unavailable';

const props = defineProps<{
  plugins: PluginListItemDto[];
  context?: PluginContext;
  isLoading?: boolean;
  showConfigButton?: boolean;
  canManage?: boolean;
}>();

const emit = defineEmits<{
  install: [pluginId: string];
  uninstall: [pluginId: string];
  configure: [pluginId: string];
  toggle: [pluginId: string];
}>();

const searchValue = ref('');
const filter = ref<PluginFilter>('all');

const filterOptions: { value: PluginFilter; label: string }[] = [
  { value: 'all', label: 'organizations.settings.pluginsManager.filters.all' },
  { value: 'installed', label: 'organizations.settings.pluginsManager.filters.installed' },
  { value: 'available', label: 'organizations.settings.pluginsManager.filters.available' },
  { value: 'unavailable', label: 'organizations.settings.pluginsManager.filters.unavailable' },
];

const showUninstallDialog = ref(false);
const pluginToUninstall = ref<PluginListItemDto | null>(null);

const showDetailDialog = ref(false);
const pluginToView = ref<PluginListItemDto | null>(null);

const filteredPlugins = computed(() => {
  let plugins = props.plugins;

  if (searchValue.value) {
    const query = searchValue.value.toLowerCase();
    plugins = plugins.filter(
      (p) =>
        p.manifest.name.toLowerCase().includes(query) ||
        p.manifest.description?.toLowerCase().includes(query),
    );
  }

  if (filter.value === 'installed') {
    plugins = plugins.filter((p) => p.config !== undefined);
  } else if (filter.value === 'available') {
    plugins = plugins.filter((p) => p.isProvisioned && p.config === undefined);
  } else if (filter.value === 'unavailable') {
    plugins = plugins.filter((p) => !p.isProvisioned && p.config === undefined);
  }

  return plugins;
});

const hasActiveFilters = computed(() => searchValue.value !== '' || filter.value !== 'all');

function clearFilters() {
  searchValue.value = '';
  filter.value = 'all';
}

function handleFilterChange(
  value: string | number | bigint | boolean | Record<string, unknown> | null,
) {
  filter.value = (value as PluginFilter | null) ?? 'all';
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
    <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div class="relative w-full sm:max-w-sm">
        <Search class="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
        <Input
          v-model="searchValue"
          :placeholder="t('organizations.settings.pluginsManager.searchPlaceholder')"
          class="pl-9"
        />
      </div>

      <Select
        :model-value="filter"
        @update:model-value="handleFilterChange"
      >
        <SelectTrigger class="w-full sm:w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem
            v-for="option in filterOptions"
            :key="option.value"
            :value="option.value"
          >
            {{ t(option.label) }}
          </SelectItem>
        </SelectContent>
      </Select>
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
      class="border"
    >
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Puzzle />
        </EmptyMedia>
        <EmptyTitle>
          {{
            hasActiveFilters
              ? t('common.empty.noResults')
              : t('organizations.settings.pluginsManager.empty.title')
          }}
        </EmptyTitle>
        <EmptyDescription>
          {{
            hasActiveFilters
              ? t('common.empty.noResultsDescription')
              : t('organizations.settings.pluginsManager.empty.description')
          }}
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent v-if="hasActiveFilters">
        <Button
          variant="outline"
          @click="clearFilters"
        >
          {{ t('common.actions.clearFilters') }}
        </Button>
      </EmptyContent>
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
            {{
              t('organizations.settings.pluginsManager.uninstallConfirmTitle', {
                name: pluginToUninstall?.manifest.name ?? '',
              })
            }}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {{ t('organizations.settings.pluginsManager.uninstallConfirmDescription') }}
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
