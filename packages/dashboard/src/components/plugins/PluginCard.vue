<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Download, Lock, MoreHorizontal, Settings, Trash2, Dot } from 'lucide-vue-next';
import type { PluginListItemDto, PluginContext } from '@/types';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const { t } = useI18n();

const props = defineProps<{
  plugin: PluginListItemDto;
  context?: PluginContext;
  isLoading?: boolean;
  showConfigButton?: boolean;
  canManage?: boolean;
}>();

const emit = defineEmits<{
  install: [pluginId: string];
  uninstall: [pluginId: string];
  configure: [pluginId: string];
  detail: [pluginId: string];
  toggle: [pluginId: string];
}>();

const isInstalled = computed(() => props.plugin.config !== undefined);
const isAvailable = computed(() => props.plugin.isProvisioned && !isInstalled.value);
const isUnavailable = computed(() => !props.plugin.isProvisioned);
const isSuspended = computed(() => isInstalled.value && !props.plugin.isProvisioned);

const hasConfigSchema = computed(() => {
  const schema = props.plugin.manifest.configSchema;
  if (!schema) return false;

  const context = props.context ?? 'organization';
  const contextSchema = context === 'organization' ? schema.organization : schema.calendar;
  return contextSchema && Object.keys(contextSchema).length > 0;
});

const canConfigure = computed(() => {
  return props.showConfigButton && isInstalled.value && hasConfigSchema.value;
});

const iconUrl = computed(() => props.plugin.manifest.iconUrl);

const initials = computed(
  () =>
    props.plugin.manifest.name
      ?.split(' ')
      .map((w) => w[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() ?? '',
);
</script>

<template>
  <div
    class="hover:bg-muted/50 flex cursor-pointer items-center gap-4 rounded-lg border p-4 transition-colors"
    :class="{ 'opacity-60': isUnavailable }"
    @click="emit('detail', plugin.manifest.id)"
  >
    <Avatar class="size-16 rounded-lg border">
      <AvatarImage
        v-if="iconUrl"
        :src="iconUrl"
        :alt="plugin.manifest.name"
      />
      <AvatarFallback class="rounded-lg text-sm font-semibold">
        {{ initials }}
      </AvatarFallback>
    </Avatar>

    <div class="min-w-0 flex-1">
      <div class="flex items-center gap-2">
        <span class="truncate text-sm font-medium">{{ plugin.manifest.name }}</span>
        <Badge
          v-if="isSuspended"
          variant="outline"
          class="shrink-0 text-xs text-amber-600"
        >
          {{ t('organizations.settings.pluginsManager.status.suspended') }}
        </Badge>
        <Badge
          v-else-if="isInstalled"
          variant="secondary"
          class="shrink-0 text-xs"
        >
          {{ t('organizations.settings.pluginsManager.filters.installed') }}
        </Badge>
        <Badge
          v-else-if="isAvailable"
          variant="outline"
          class="shrink-0 text-xs"
        >
          {{ t('organizations.settings.pluginsManager.status.available') }}
        </Badge>
        <Badge
          v-else
          variant="outline"
          class="shrink-0 text-xs opacity-60"
        >
          {{ t('organizations.settings.pluginsManager.status.unavailable') }}
        </Badge>
      </div>
      <p
        v-if="plugin.manifest.description"
        class="text-muted-foreground line-clamp-1 text-sm"
      >
        {{ plugin.manifest.description }}
      </p>
      <div class="text-muted-foreground mt-0.5 flex items-center gap-2 text-xs">
        <span class="font-mono">{{
          t('organizations.settings.pluginsManager.versionShort', {
            version: plugin.manifest.version,
          })
        }}</span>
        <span><Dot /></span>
        <span>{{
          t('organizations.settings.pluginsManager.by', { author: plugin.manifest.author })
        }}</span>
      </div>
    </div>

    <div
      class="shrink-0"
      @click.stop
    >
      <template v-if="isSuspended">
        <div class="flex items-center gap-2">
          <Tooltip>
            <TooltipTrigger as-child>
              <span>
                <Switch
                  :model-value="plugin.isEnabled"
                  disabled
                />
              </span>
            </TooltipTrigger>
            <TooltipContent>
              {{ t('organizations.settings.pluginsManager.status.suspendedTooltip') }}
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger as-child>
              <span>
                <Button
                  variant="ghost"
                  size="icon"
                  class="h-8 w-8"
                  disabled
                >
                  <MoreHorizontal class="h-4 w-4" />
                </Button>
              </span>
            </TooltipTrigger>
            <TooltipContent>
              {{ t('organizations.settings.pluginsManager.status.suspendedTooltip') }}
            </TooltipContent>
          </Tooltip>
        </div>
      </template>

      <template v-else-if="isUnavailable">
        <Tooltip>
          <TooltipTrigger as-child>
            <span>
              <Button
                variant="ghost"
                size="icon"
                class="h-8 w-8"
                disabled
              >
                <Lock class="h-4 w-4" />
              </Button>
            </span>
          </TooltipTrigger>
          <TooltipContent>
            {{ t('organizations.settings.pluginsManager.contactAdmin') }}
          </TooltipContent>
        </Tooltip>
      </template>

      <template v-else-if="isAvailable">
        <Tooltip v-if="props.canManage === false">
          <TooltipTrigger as-child>
            <span>
              <Button
                variant="outline"
                size="sm"
                disabled
              >
                <Download class="mr-2 h-4 w-4" />
                {{ t('organizations.settings.pluginsManager.install') }}
              </Button>
            </span>
          </TooltipTrigger>
          <TooltipContent>{{ t('permissions.readOnly.tooltip') }}</TooltipContent>
        </Tooltip>
        <Button
          v-else
          variant="outline"
          size="sm"
          :disabled="props.isLoading"
          @click="emit('install', plugin.manifest.id)"
        >
          <Download class="mr-2 h-4 w-4" />
          {{ t('organizations.settings.pluginsManager.install') }}
        </Button>
      </template>

      <template v-else-if="isInstalled">
        <div class="flex items-center gap-2">
          <Tooltip v-if="props.canManage === false">
            <TooltipTrigger as-child>
              <span>
                <Switch
                  :model-value="plugin.isEnabled"
                  disabled
                />
              </span>
            </TooltipTrigger>
            <TooltipContent>{{ t('permissions.readOnly.tooltip') }}</TooltipContent>
          </Tooltip>
          <Switch
            v-else
            :model-value="plugin.isEnabled"
            :disabled="props.isLoading"
            @update:model-value="emit('toggle', plugin.manifest.id)"
          />

          <Tooltip v-if="props.canManage === false">
            <TooltipTrigger as-child>
              <span>
                <Button
                  variant="ghost"
                  size="icon"
                  class="h-8 w-8"
                  disabled
                >
                  <MoreHorizontal class="h-4 w-4" />
                </Button>
              </span>
            </TooltipTrigger>
            <TooltipContent>{{ t('permissions.readOnly.tooltip') }}</TooltipContent>
          </Tooltip>
          <DropdownMenu v-else>
            <DropdownMenuTrigger as-child>
              <Button
                variant="ghost"
                size="icon"
                class="h-8 w-8"
              >
                <MoreHorizontal class="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                v-if="canConfigure"
                @click="emit('configure', plugin.manifest.id)"
              >
                <Settings class="mr-2 h-4 w-4" />
                {{ t('plugins.config.configure') }}
              </DropdownMenuItem>
              <DropdownMenuSeparator v-if="canConfigure" />
              <DropdownMenuItem
                class="text-destructive focus:text-destructive"
                @click="emit('uninstall', plugin.manifest.id)"
              >
                <Trash2 class="mr-2 h-4 w-4" />
                {{ t('organizations.settings.pluginsManager.uninstall') }}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </template>
    </div>
  </div>
</template>
