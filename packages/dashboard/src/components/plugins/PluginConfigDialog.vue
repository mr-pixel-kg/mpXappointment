<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import type { PluginManifestResponseDto, ConfigSchema, PluginContext } from '@/types';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import PluginConfigForm from './PluginConfigForm.vue';

const { t } = useI18n();

const formRef = ref<InstanceType<typeof PluginConfigForm> | null>(null);

const props = defineProps<{
  open: boolean;
  plugin: PluginManifestResponseDto | null;
  context?: PluginContext;
  currentConfig?: Record<string, unknown>;
  inheritedConfig?: Record<string, unknown>;
  isLoading?: boolean;
  isSaving?: boolean;
  organizationId?: string;
  calendarId?: string;
}>();

const emit = defineEmits<{
  'update:open': [open: boolean];
  save: [config: Record<string, unknown>];
  'oauth-changed': [];
}>();

const iconUrl = computed(() => props.plugin?.iconUrl);

const initials = computed(
  () =>
    props.plugin?.name
      ?.split(' ')
      .map((w) => w[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() ?? '',
);

const schema = computed<ConfigSchema | null>(() => {
  if (!props.plugin?.configSchema) return null;

  const ctx = props.context ?? 'organization';
  return ctx === 'organization'
    ? (props.plugin.configSchema.organization ?? null)
    : (props.plugin.configSchema.calendar ?? null);
});

const hasGroups = computed(() => {
  if (!schema.value) return false;
  return Object.values(schema.value).some((field) => field.group);
});

const groups = computed<string[]>(() => {
  if (!hasGroups.value || !schema.value) return [];
  const seen = new Set<string>();
  for (const field of Object.values(schema.value)) {
    if (field.group) seen.add(field.group);
  }
  const result = Array.from(seen);
  const hasUngrouped = Object.values(schema.value).some((field) => !field.group);
  if (hasUngrouped) {
    result.push('_ungrouped');
  }
  return result;
});

const activeGroup = ref<string>('');

watch(
  [() => props.open, groups],
  ([open, grps]) => {
    if (open && grps.length && !grps.includes(activeGroup.value)) {
      activeGroup.value = grps[0] ?? '';
    }
  },
  { immediate: true },
);

function handleOpenChange(open: boolean) {
  emit('update:open', open);
}

function handleSubmit(config: Record<string, unknown>) {
  emit('save', config);
}

function handleReset() {
  formRef.value?.reset();
}

function groupLabel(group: string): string {
  if (group === '_ungrouped') return t('plugins.config.general');
  return group;
}
</script>

<template>
  <Dialog
    :open="open"
    @update:open="handleOpenChange"
  >
    <DialogContent
      :class="[
        'flex h-[85vh] flex-col gap-0 overflow-hidden p-0',
        hasGroups ? 'sm:max-w-3xl' : 'sm:max-w-2xl',
      ]"
    >
      <div class="border-b px-6 pt-6 pb-4">
        <DialogHeader>
          <div class="flex items-start gap-3.5">
            <Avatar class="size-11 rounded-lg border">
              <AvatarImage
                v-if="iconUrl"
                :src="iconUrl"
                :alt="plugin?.name ?? ''"
              />
              <AvatarFallback class="rounded-lg text-sm font-semibold">
                {{
                  initials
                }}
              </AvatarFallback>
            </Avatar>
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2">
                <DialogTitle class="text-[17px]">
                  {{ t('plugins.config.title', { name: plugin?.name ?? '' }) }}
                </DialogTitle>
                <Badge
                  v-if="plugin?.version"
                  variant="outline"
                  class="font-mono text-xs"
                >
                  {{
                    t('organizations.settings.pluginsManager.versionShort', {
                      version: plugin.version,
                    })
                  }}
                </Badge>
              </div>
              <DialogDescription v-if="plugin?.description">
                {{ plugin.description }}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
      </div>

      <div class="flex min-h-0 flex-1">
        <nav
          v-if="hasGroups && groups.length > 1"
          class="bg-muted/50 w-[190px] shrink-0 overflow-y-auto border-r px-2 py-3"
        >
          <button
            v-for="group in groups"
            :key="group"
            type="button"
            :class="[
              'mb-0.5 flex w-full min-w-0 items-center rounded-md px-2.5 py-2 text-left text-sm transition-colors',
              activeGroup === group
                ? 'bg-background font-medium shadow-sm'
                : 'text-muted-foreground hover:bg-muted',
            ]"
            :title="groupLabel(group)"
            @click="activeGroup = group"
          >
            <span class="min-w-0 flex-1 truncate">{{ groupLabel(group) }}</span>
          </button>
        </nav>

        <ScrollArea class="flex-1">
          <div class="px-6 py-5">
            <div
              v-if="isLoading"
              class="space-y-4"
            >
              <Skeleton class="h-10 w-full" />
              <Skeleton class="h-10 w-full" />
              <Skeleton class="h-10 w-full" />
            </div>

            <div
              v-else-if="!schema"
              class="text-muted-foreground py-8 text-center"
            >
              {{ t('plugins.config.noSchema') }}
            </div>

            <PluginConfigForm
              v-else
              ref="formRef"
              :schema="schema"
              :current-config="currentConfig"
              :inherited-config="inheritedConfig"
              :is-saving="isSaving"
              :organization-id="organizationId"
              :calendar-id="calendarId"
              :plugin-name="plugin?.name"
              :active-group="activeGroup"
              @submit="handleSubmit"
              @oauth-changed="emit('oauth-changed')"
            />
          </div>
        </ScrollArea>
      </div>

      <div class="flex items-center justify-between border-t px-6 py-4">
        <div class="flex gap-2">
          <Button
            variant="outline"
            :disabled="isSaving"
            @click="emit('update:open', false)"
          >
            {{ t('common.actions.cancel') }}
          </Button>
          <Button
            variant="ghost"
            :disabled="isSaving"
            @click="handleReset"
          >
            {{ t('plugins.config.resetToDefault') }}
          </Button>
        </div>
        <Button
          type="submit"
          form="plugin-config-form"
          :disabled="isSaving"
        >
          {{ isSaving ? t('common.status.saving') : t('common.actions.save') }}
        </Button>
      </div>
    </DialogContent>
  </Dialog>
</template>
