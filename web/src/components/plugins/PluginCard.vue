<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Download, Trash2, Lock, Settings } from 'lucide-vue-next';
import type { PluginListItemDto, PluginContext } from '@/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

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
}>();

const isInstalled = computed(() => props.plugin.isEnabled);
const isAvailable = computed(() => props.plugin.isProvisioned && !props.plugin.isEnabled);
const isUnavailable = computed(() => !props.plugin.isProvisioned);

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
</script>

<template>
  <Card class="flex h-full flex-col" :class="{ 'opacity-60': isUnavailable }">
    <CardHeader class="pb-3">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0 flex-1">
          <CardTitle class="truncate text-base">
            {{ plugin.manifest.name }}
          </CardTitle>
          <CardDescription class="text-xs">v{{ plugin.manifest.version }}</CardDescription>
        </div>
        <Badge v-if="isInstalled" variant="secondary" class="shrink-0">
          {{ t('organizations.settings.pluginsManager.filters.installed') }}
        </Badge>
        <Badge v-else-if="isAvailable" variant="outline" class="shrink-0">
          {{ t('organizations.settings.pluginsManager.status.available') }}
        </Badge>
        <Badge v-else variant="outline" class="shrink-0 opacity-60">
          {{ t('organizations.settings.pluginsManager.status.unavailable') }}
        </Badge>
      </div>
    </CardHeader>

    <CardContent class="flex-1 pb-3">
      <p v-if="plugin.manifest.description" class="text-muted-foreground line-clamp-3 text-sm">
        {{ plugin.manifest.description }}
      </p>
    </CardContent>

    <CardFooter>
      <!-- Available: Install button -->
      <template v-if="isAvailable">
        <Tooltip v-if="props.canManage === false" class="w-full">
          <TooltipTrigger as-child>
            <span class="w-full">
              <Button size="sm" class="w-full" disabled>
                <Download class="mr-2 h-4 w-4 shrink-0" />
                <span class="truncate">
                  {{ t('organizations.settings.pluginsManager.install') }}
                </span>
              </Button>
            </span>
          </TooltipTrigger>
          <TooltipContent>{{ t('permissions.readOnly.tooltip') }}</TooltipContent>
        </Tooltip>
        <Button
          v-else
          size="sm"
          class="w-full"
          :disabled="props.isLoading"
          @click="emit('install', plugin.manifest.id)"
        >
          <Download class="mr-2 h-4 w-4 shrink-0" />
          <span class="truncate">
            {{ t('organizations.settings.pluginsManager.install') }}
          </span>
        </Button>
      </template>

      <!-- Installed: Configure (icon) and Uninstall (text) buttons -->
      <template v-else-if="isInstalled">
        <div class="flex w-full items-center gap-2">
          <template v-if="props.canManage === false">
            <Tooltip v-if="canConfigure">
              <TooltipTrigger as-child>
                <span>
                  <Button variant="outline" size="icon" class="h-8 w-8 shrink-0" disabled>
                    <Settings class="h-4 w-4" />
                  </Button>
                </span>
              </TooltipTrigger>
              <TooltipContent>{{ t('permissions.readOnly.tooltip') }}</TooltipContent>
            </Tooltip>
            <Tooltip class="flex-1">
              <TooltipTrigger as-child>
                <span class="block w-full">
                  <Button variant="outline" size="sm" class="w-full" disabled>
                    <Trash2 class="mr-2 h-4 w-4 shrink-0" />
                    <span class="truncate">
                      {{ t('organizations.settings.pluginsManager.uninstall') }}
                    </span>
                  </Button>
                </span>
              </TooltipTrigger>
              <TooltipContent>{{ t('permissions.readOnly.tooltip') }}</TooltipContent>
            </Tooltip>
          </template>
          <template v-else>
            <Tooltip v-if="canConfigure">
              <TooltipTrigger as-child>
                <Button
                  variant="outline"
                  size="icon"
                  class="h-8 w-8 shrink-0"
                  :disabled="props.isLoading"
                  @click="emit('configure', plugin.manifest.id)"
                >
                  <Settings class="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{{ t('plugins.config.configure') }}</TooltipContent>
            </Tooltip>
            <Button
              variant="outline"
              size="sm"
              class="flex-1"
              :disabled="props.isLoading"
              @click="emit('uninstall', plugin.manifest.id)"
            >
              <Trash2 class="mr-2 h-4 w-4 shrink-0" />
              <span class="truncate">
                {{ t('organizations.settings.pluginsManager.uninstall') }}
              </span>
            </Button>
          </template>
        </div>
      </template>

      <!-- Unavailable: Locked button -->
      <template v-else>
        <Tooltip class="w-full">
          <TooltipTrigger as-child>
            <span class="w-full">
              <Button variant="outline" size="sm" class="w-full" disabled>
                <Lock class="mr-2 h-4 w-4 shrink-0" />
                <span class="truncate">
                  {{ t('organizations.settings.pluginsManager.status.unavailable') }}
                </span>
              </Button>
            </span>
          </TooltipTrigger>
          <TooltipContent>
            {{ t('organizations.settings.pluginsManager.contactAdmin') }}
          </TooltipContent>
        </Tooltip>
      </template>
    </CardFooter>
  </Card>
</template>
