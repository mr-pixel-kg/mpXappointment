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
  <Card :class="{ 'opacity-60': isUnavailable }">
    <CardHeader class="pb-3">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0 space-y-1">
          <CardTitle class="truncate text-base" :class="{ 'text-muted-foreground': isUnavailable }">
            {{ plugin.manifest.name }}
          </CardTitle>
          <CardDescription class="text-xs">{{ plugin.manifest.version }}</CardDescription>
        </div>

        <Badge
          v-if="isInstalled"
          variant="secondary"
          class="shrink-0 border-green-500/50 bg-green-500/10 text-green-600"
        >
          {{ t('organizations.settings.pluginsManager.filters.installed') }}
        </Badge>
        <Badge v-else-if="isAvailable" variant="secondary" class="shrink-0">
          {{ t('organizations.settings.pluginsManager.status.available') }}
        </Badge>
        <Badge v-else variant="outline" class="shrink-0 opacity-60">
          {{ t('organizations.settings.pluginsManager.status.unavailable') }}
        </Badge>
      </div>
    </CardHeader>

    <CardContent v-if="plugin.manifest.description" class="pt-0">
      <p class="text-muted-foreground line-clamp-2 text-sm">
        {{ plugin.manifest.description }}
      </p>
    </CardContent>

    <CardFooter class="gap-2 pt-3">
      <template v-if="isAvailable">
        <Tooltip v-if="props.canManage === false">
          <TooltipTrigger as-child>
            <span>
              <Button size="sm" disabled>
                <Download class="mr-2 h-4 w-4" />
                {{ t('organizations.settings.pluginsManager.install') }}
              </Button>
            </span>
          </TooltipTrigger>
          <TooltipContent>{{ t('permissions.readOnly.tooltip') }}</TooltipContent>
        </Tooltip>
        <Button
          v-else
          size="sm"
          :disabled="props.isLoading"
          @click="emit('install', plugin.manifest.id)"
        >
          <Download class="mr-2 h-4 w-4" />
          {{ t('organizations.settings.pluginsManager.install') }}
        </Button>
      </template>

      <template v-else-if="isInstalled">
        <template v-if="props.canManage === false">
          <Tooltip v-if="canConfigure">
            <TooltipTrigger as-child>
              <span>
                <Button variant="outline" size="sm" disabled>
                  <Settings class="mr-2 h-4 w-4" />
                  {{ t('plugins.config.configure') }}
                </Button>
              </span>
            </TooltipTrigger>
            <TooltipContent>{{ t('permissions.readOnly.tooltip') }}</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger as-child>
              <span>
                <Button variant="outline" size="sm" disabled>
                  <Trash2 class="mr-2 h-4 w-4" />
                  {{ t('organizations.settings.pluginsManager.uninstall') }}
                </Button>
              </span>
            </TooltipTrigger>
            <TooltipContent>{{ t('permissions.readOnly.tooltip') }}</TooltipContent>
          </Tooltip>
        </template>
        <template v-else>
          <Button
            v-if="canConfigure"
            variant="outline"
            size="sm"
            :disabled="props.isLoading"
            @click="emit('configure', plugin.manifest.id)"
          >
            <Settings class="mr-2 h-4 w-4" />
            {{ t('plugins.config.configure') }}
          </Button>
          <Button
            variant="outline"
            size="sm"
            :disabled="props.isLoading"
            @click="emit('uninstall', plugin.manifest.id)"
          >
            <Trash2 class="mr-2 h-4 w-4" />
            {{ t('organizations.settings.pluginsManager.uninstall') }}
          </Button>
        </template>
      </template>

      <Button v-else variant="outline" size="sm" disabled>
        <Lock class="mr-2 h-4 w-4" />
        {{ t('organizations.settings.pluginsManager.contactAdmin') }}
      </Button>
    </CardFooter>
  </Card>
</template>
