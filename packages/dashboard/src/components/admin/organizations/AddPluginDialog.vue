<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { Loader2, Search, Package, Dot } from 'lucide-vue-next';
import type { PluginListItemDto } from '@/types';
import { organizationPluginsApi } from '@/api/plugins.api';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

const props = defineProps<{
  open: boolean;
  organizationId: string;
  isLoading?: boolean;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  submit: [pluginId: string, isProvisioned: boolean];
}>();

const { t } = useI18n();

const searchQuery = ref('');
const selectedPlugin = ref<PluginListItemDto | null>(null);
const isProvisioned = ref(true);
const allPlugins = ref<PluginListItemDto[]>([]);
const isFetchingPlugins = ref(false);

const availablePlugins = computed(() => allPlugins.value.filter((p) => !p.isProvisioned));

const filteredPlugins = computed(() => {
  if (!searchQuery.value.trim()) {
    return availablePlugins.value;
  }
  const query = searchQuery.value.toLowerCase();
  return availablePlugins.value.filter(
    (plugin) =>
      plugin.manifest.name.toLowerCase().includes(query) ||
      (plugin.manifest.description?.toLowerCase().includes(query) ?? false),
  );
});

async function fetchPlugins() {
  isFetchingPlugins.value = true;
  try {
    allPlugins.value = await organizationPluginsApi.getAll(props.organizationId);
  } catch (error) {
    console.error('Failed to fetch plugins:', error);
    allPlugins.value = [];
  } finally {
    isFetchingPlugins.value = false;
  }
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      resetForm();
      fetchPlugins();
    }
  },
);

function resetForm() {
  searchQuery.value = '';
  selectedPlugin.value = null;
  isProvisioned.value = true;
  allPlugins.value = [];
}

function selectPlugin(plugin: PluginListItemDto) {
  selectedPlugin.value = plugin;
  searchQuery.value = '';
}

function clearSelection() {
  selectedPlugin.value = null;
}

function close() {
  emit('update:open', false);
}

function handleSubmit() {
  if (!selectedPlugin.value) return;
  emit('submit', selectedPlugin.value.manifest.id, isProvisioned.value);
}

const canSubmit = computed(() => !!selectedPlugin.value && !props.isLoading);

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}
</script>

<template>
  <Dialog
    :open="open"
    @update:open="close"
  >
    <DialogContent class="sm:max-w-xl">
      <DialogHeader>
        <DialogTitle>{{ t('admin.organizations.addPluginDialog.title') }}</DialogTitle>
        <DialogDescription>
          {{ t('admin.organizations.addPluginDialog.description') }}
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-4 py-4">
        <div
          v-if="isFetchingPlugins"
          class="space-y-3"
        >
          <Skeleton class="h-10 w-full" />
          <div class="space-y-2">
            <Skeleton class="h-[72px] w-full" />
            <Skeleton class="h-[72px] w-full" />
            <Skeleton class="h-[72px] w-full" />
          </div>
        </div>

        <div
          v-else-if="!selectedPlugin"
          class="space-y-2"
        >
          <Label>{{ t('admin.organizations.addPluginDialog.searchLabel') }}</Label>
          <div class="relative">
            <Search
              class="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
            />
            <Input
              v-model="searchQuery"
              type="text"
              :placeholder="t('admin.organizations.addPluginDialog.searchPlaceholder')"
              class="pl-9"
              :disabled="props.isLoading"
            />
          </div>

          <ScrollArea
            v-if="filteredPlugins.length > 0"
            class="h-64 rounded-md border"
          >
            <div class="divide-y">
              <button
                v-for="plugin in filteredPlugins"
                :key="plugin.manifest.id"
                type="button"
                class="hover:bg-muted flex w-full items-center gap-3 p-3 text-left transition-colors"
                @click="selectPlugin(plugin)"
              >
                <Avatar class="size-10 shrink-0 rounded-lg border">
                  <AvatarImage
                    v-if="plugin.manifest.iconUrl"
                    :src="plugin.manifest.iconUrl"
                    :alt="plugin.manifest.name"
                  />
                  <AvatarFallback class="rounded-lg text-xs font-semibold">
                    {{ getInitials(plugin.manifest.name) }}
                  </AvatarFallback>
                </Avatar>
                <div class="min-w-0 flex-1">
                  <p class="truncate text-sm font-medium">
                    {{ plugin.manifest.name }}
                  </p>
                  <p
                    v-if="plugin.manifest.description"
                    class="text-muted-foreground mt-0.5 line-clamp-1 text-sm break-words"
                  >
                    {{ plugin.manifest.description }}
                  </p>
                  <div class="text-muted-foreground mt-0.5 flex items-center text-xs">
                    <span class="font-mono">
                      {{
                        t('organizations.settings.pluginsManager.versionShort', {
                          version: plugin.manifest.version,
                        })
                      }}
                    </span>
                    <Dot class="size-4 shrink-0" />
                    <span class="truncate">
                      {{
                        t('organizations.settings.pluginsManager.by', {
                          author: plugin.manifest.author,
                        })
                      }}
                    </span>
                  </div>
                </div>
              </button>
            </div>
          </ScrollArea>

          <p
            v-else-if="availablePlugins.length === 0 && searchQuery.trim() === ''"
            class="text-muted-foreground py-4 text-center text-sm"
          >
            {{ t('admin.organizations.addPluginDialog.allProvisioned') }}
          </p>

          <p
            v-else-if="filteredPlugins.length === 0"
            class="text-muted-foreground py-4 text-center text-sm"
          >
            {{ t('admin.organizations.addPluginDialog.noResults') }}
          </p>
        </div>

        <div
          v-else
          class="space-y-4"
        >
          <Label>{{ t('admin.organizations.addPluginDialog.selectedPlugin') }}</Label>
          <div class="bg-muted/50 flex items-start gap-3 rounded-lg border p-3">
            <Avatar class="size-10 shrink-0 rounded-lg border">
              <AvatarImage
                v-if="selectedPlugin.manifest.iconUrl"
                :src="selectedPlugin.manifest.iconUrl"
                :alt="selectedPlugin.manifest.name"
              />
              <AvatarFallback class="rounded-lg text-xs font-semibold">
                {{ getInitials(selectedPlugin.manifest.name) }}
              </AvatarFallback>
            </Avatar>
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2">
                <p class="text-sm font-medium break-words">
                  {{ selectedPlugin.manifest.name }}
                </p>
                <Badge
                  variant="outline"
                  class="text-muted-foreground shrink-0 text-xs"
                >
                  {{ selectedPlugin.manifest.version }}
                </Badge>
              </div>
              <p
                v-if="selectedPlugin.manifest.description"
                class="text-muted-foreground mt-0.5 line-clamp-2 text-sm break-words"
              >
                {{ selectedPlugin.manifest.description }}
              </p>
              <div class="text-muted-foreground mt-1 flex items-center text-xs">
                <span class="truncate">
                  {{
                    t('organizations.settings.pluginsManager.by', {
                      author: selectedPlugin.manifest.author,
                    })
                  }}
                </span>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              class="shrink-0"
              @click="clearSelection"
            >
              {{ t('common.actions.change') }}
            </Button>
          </div>

          <div class="space-y-4 pt-2">
            <div class="flex items-center justify-between rounded-lg border p-4">
              <div class="space-y-0.5">
                <Label>{{ t('admin.organizations.addPluginDialog.enablePlugin') }}</Label>
                <p class="text-muted-foreground text-sm">
                  {{ t('admin.organizations.addPluginDialog.enableDescription') }}
                </p>
              </div>
              <Switch
                v-model:model-value="isProvisioned"
                :disabled="props.isLoading"
              />
            </div>
          </div>
        </div>
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          :disabled="props.isLoading"
          @click="close"
        >
          {{ t('common.actions.cancel') }}
        </Button>
        <Button
          :disabled="!canSubmit"
          @click="handleSubmit"
        >
          <Loader2
            v-if="props.isLoading"
            class="mr-2 h-4 w-4 animate-spin"
          />
          <Package
            v-else
            class="mr-2 h-4 w-4"
          />
          {{
            props.isLoading
              ? t('admin.organizations.addPluginDialog.adding')
              : t('admin.organizations.addPluginDialog.submit')
          }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
