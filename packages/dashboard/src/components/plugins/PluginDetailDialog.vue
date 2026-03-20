<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { PluginListItemDto, PluginContext } from '@/types';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Download, Settings, Trash2 } from 'lucide-vue-next';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';

const { t } = useI18n();

const props = defineProps<{
  plugin: PluginListItemDto | null;
  open: boolean;
  context?: PluginContext;
  showConfigButton?: boolean;
  canManage?: boolean;
  isLoading?: boolean;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  install: [pluginId: string];
  uninstall: [pluginId: string];
  configure: [pluginId: string];
  toggle: [pluginId: string];
}>();

const isInstalled = computed(() => props.plugin?.config !== undefined);
const isAvailable = computed(() => (props.plugin?.isProvisioned ?? false) && !isInstalled.value);
const isSuspended = computed(() => isInstalled.value && !(props.plugin?.isProvisioned ?? false));
const isDisabled = computed(() => props.canManage === false || isSuspended.value);
const disabledTooltip = computed(() =>
  isSuspended.value
    ? t('organizations.settings.pluginsManager.status.suspendedTooltip')
    : t('permissions.readOnly.tooltip'),
);

const hasConfigSchema = computed(() => {
  const schema = props.plugin?.manifest.configSchema;
  if (!schema) return false;
  const ctx = props.context ?? 'organization';
  const contextSchema = ctx === 'organization' ? schema.organization : schema.calendar;
  return contextSchema && Object.keys(contextSchema).length > 0;
});

const canConfigure = computed(() => {
  return props.showConfigButton && isInstalled.value && hasConfigSchema.value;
});

const iconUrl = computed(() => props.plugin?.manifest.iconUrl);

const initials = computed(
  () =>
    props.plugin?.manifest.name
      ?.split(' ')
      .map((w) => w[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() ?? '',
);

function close() {
  emit('update:open', false);
}
</script>

<template>
  <Dialog
    :open="open"
    @update:open="emit('update:open', $event)"
  >
    <DialogContent class="flex max-h-[85vh] flex-col overflow-hidden sm:max-w-140">
      <DialogHeader class="border-b pb-5">
        <div class="flex items-start gap-3.5">
          <Avatar class="size-11 rounded-lg border">
            <AvatarImage
              v-if="iconUrl"
              :src="iconUrl"
              :alt="plugin?.manifest.name ?? ''"
            />
            <AvatarFallback class="rounded-lg text-sm font-semibold">
              {{ initials }}
            </AvatarFallback>
          </Avatar>
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2">
              <DialogTitle class="text-[17px]">
                {{ plugin?.manifest.name }}
              </DialogTitle>
              <Badge
                v-if="isSuspended"
                variant="outline"
                class="shrink-0 text-xs text-amber-600"
              >
                {{ t('organizations.settings.pluginsManager.status.suspended') }}
              </Badge>
            </div>
            <DialogDescription class="text-xs">
              {{
                t('organizations.settings.pluginsManager.by', { author: plugin?.manifest.author })
              }}
            </DialogDescription>
          </div>
        </div>
      </DialogHeader>

      <div
        v-if="plugin"
        class="flex-1 space-y-5 overflow-y-auto"
      >
        <p class="text-muted-foreground text-[13.5px] leading-relaxed">
          {{ plugin.manifest.longDescription || plugin.manifest.description }}
        </p>

        <div class="grid grid-cols-3 gap-3">
          <div class="bg-muted/50 rounded-lg border p-3">
            <div
              class="text-muted-foreground mb-1 text-[11px] font-medium tracking-wider uppercase"
            >
              {{ t('organizations.settings.pluginsManager.category') }}
            </div>
            <div class="font-mono text-sm font-semibold">
              {{ t('organizations.settings.pluginsManager.categoryDefault') }}
            </div>
          </div>
          <div class="bg-muted/50 rounded-lg border p-3">
            <div
              class="text-muted-foreground mb-1 text-[11px] font-medium tracking-wider uppercase"
            >
              {{ t('organizations.settings.pluginsManager.version') }}
            </div>
            <div class="font-mono text-sm font-semibold">
              {{ plugin.manifest.version }}
            </div>
          </div>
          <div class="bg-muted/50 rounded-lg border p-3">
            <div
              class="text-muted-foreground mb-1 text-[11px] font-medium tracking-wider uppercase"
            >
              {{ t('organizations.settings.pluginsManager.installations') }}
            </div>
            <div class="font-mono text-sm font-semibold">
              {{ plugin.installationCount ?? 0 }}
            </div>
          </div>
        </div>
      </div>

      <DialogFooter
        v-if="plugin"
        class="border-t pt-4"
      >
        <template v-if="isInstalled">
          <div class="flex w-full items-center justify-between">
            <Tooltip v-if="isDisabled">
              <TooltipTrigger as-child>
                <span>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled
                    class="text-destructive"
                  >
                    <Trash2 class="mr-2 h-4 w-4" />
                    {{ t('organizations.settings.pluginsManager.uninstall') }}
                  </Button>
                </span>
              </TooltipTrigger>
              <TooltipContent>{{ disabledTooltip }}</TooltipContent>
            </Tooltip>
            <Button
              v-else
              variant="ghost"
              size="sm"
              class="text-destructive hover:text-destructive"
              @click="
                close();
                emit('uninstall', plugin!.manifest.id);
              "
            >
              <Trash2 class="mr-2 h-4 w-4" />
              {{ t('organizations.settings.pluginsManager.uninstall') }}
            </Button>

            <div class="flex items-center gap-3">
              <template v-if="canConfigure">
                <Tooltip v-if="isDisabled">
                  <TooltipTrigger as-child>
                    <span>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled
                      >
                        <Settings class="mr-2 h-4 w-4" />
                        {{ t('plugins.config.configure') }}
                      </Button>
                    </span>
                  </TooltipTrigger>
                  <TooltipContent>{{ disabledTooltip }}</TooltipContent>
                </Tooltip>
                <Button
                  v-else
                  variant="outline"
                  size="sm"
                  @click="
                    close();
                    emit('configure', plugin!.manifest.id);
                  "
                >
                  <Settings class="mr-2 h-4 w-4" />
                  {{ t('plugins.config.configure') }}
                </Button>
              </template>
              <Tooltip v-if="isDisabled">
                <TooltipTrigger as-child>
                  <span>
                    <Switch
                      :model-value="plugin!.isEnabled"
                      disabled
                    />
                  </span>
                </TooltipTrigger>
                <TooltipContent>{{ disabledTooltip }}</TooltipContent>
              </Tooltip>
              <Switch
                v-else
                :model-value="plugin!.isEnabled"
                @update:model-value="emit('toggle', plugin!.manifest.id)"
              />
            </div>
          </div>
        </template>

        <template v-else-if="isAvailable">
          <div class="flex w-full justify-end">
            <Tooltip v-if="props.canManage === false">
              <TooltipTrigger as-child>
                <span>
                  <Button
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
              size="sm"
              :disabled="props.isLoading"
              @click="
                emit('install', plugin!.manifest.id);
                close();
              "
            >
              <Download class="mr-2 h-4 w-4" />
              {{ t('organizations.settings.pluginsManager.install') }}
            </Button>
          </div>
        </template>

        <template v-else>
          <Button
            variant="outline"
            @click="close()"
          >
            {{ t('common.actions.close') }}
          </Button>
        </template>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
