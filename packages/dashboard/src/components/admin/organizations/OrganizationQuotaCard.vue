<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Plus, Trash2, Check, X, Package } from 'lucide-vue-next';
import type { QuotaResponseDto, PluginQuotaResponseDto, PluginListItemDto } from '@/types';

import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

const props = defineProps<{
  quota: QuotaResponseDto | null;
  isUpdating: boolean;
  plugins?: PluginListItemDto[];
}>();

const emit = defineEmits<{
  openCreateQuota: [];
  openEditQuota: [];
  openDeleteQuota: [];
  openAddPlugin: [];
  togglePlugin: [plugin: PluginQuotaResponseDto];
  openDeletePlugin: [plugin: PluginQuotaResponseDto];
}>();

const { t } = useI18n();

function getPluginName(pluginId: string): string {
  const plugin = props.plugins?.find((p) => p.manifest.id === pluginId);
  return plugin?.manifest.name ?? pluginId;
}

function getPluginIconUrl(pluginId: string): string | undefined {
  const plugin = props.plugins?.find((p) => p.manifest.id === pluginId);
  return plugin?.manifest.iconUrl;
}

function getPluginInitials(pluginId: string): string {
  const name = getPluginName(pluginId);
  return name
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}
</script>

<template>
  <Card>
    <CardHeader class="flex flex-row items-center justify-between">
      <div>
        <CardTitle>{{ t('admin.organizations.quota.title') }}</CardTitle>
        <CardDescription>{{ t('admin.organizations.quota.description') }}</CardDescription>
      </div>
      <div class="flex gap-2">
        <template v-if="quota">
          <Button
            variant="outline"
            size="sm"
            @click="emit('openEditQuota')"
          >
            {{ t('admin.organizations.quota.editQuota') }}
          </Button>
          <Button
            variant="destructive"
            size="sm"
            @click="emit('openDeleteQuota')"
          >
            <Trash2 class="mr-1 h-4 w-4" />
            {{ t('admin.organizations.quota.deleteQuota') }}
          </Button>
        </template>
        <Button
          v-else
          size="sm"
          @click="emit('openCreateQuota')"
        >
          <Plus class="mr-1 h-4 w-4" />
          {{ t('admin.organizations.quota.createQuota') }}
        </Button>
      </div>
    </CardHeader>
    <CardContent>
      <div
        v-if="!quota"
        class="text-muted-foreground py-8 text-center text-sm"
      >
        {{ t('admin.organizations.quota.noQuota') }}
      </div>
      <template v-else>
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div class="rounded-lg border p-4">
            <span class="text-muted-foreground text-sm">{{
              t('admin.organizations.quota.status')
            }}</span>
            <div class="mt-2">
              <Badge
                :variant="quota.isActive ? 'secondary' : 'outline'"
                :class="
                  quota.isActive
                    ? 'border-green-500/50 bg-green-500/10 text-green-600'
                    : 'text-muted-foreground'
                "
              >
                <Check
                  v-if="quota.isActive"
                  class="mr-1 h-3 w-3"
                />
                <X
                  v-else
                  class="mr-1 h-3 w-3"
                />
                {{ quota.isActive ? t('admin.common.active') : t('admin.common.inactive') }}
              </Badge>
            </div>
          </div>

          <div class="rounded-lg border p-4">
            <span class="text-muted-foreground text-sm">{{
              t('admin.organizations.quota.maxUsers')
            }}</span>
            <p class="mt-2 text-2xl font-bold">
              {{ quota.maxUsers }}
            </p>
          </div>

          <div class="rounded-lg border p-4">
            <span class="text-muted-foreground text-sm">{{
              t('admin.organizations.quota.maxCalendars')
            }}</span>
            <p class="mt-2 text-2xl font-bold">
              {{ quota.maxCalendars }}
            </p>
          </div>

          <div class="rounded-lg border p-4">
            <span class="text-muted-foreground text-sm">{{
              t('admin.organizations.quota.maxForms')
            }}</span>
            <p class="mt-2 text-2xl font-bold">
              {{ quota.maxForms }}
            </p>
          </div>

          <div class="rounded-lg border p-4">
            <span class="text-muted-foreground text-sm">{{
              t('admin.organizations.quota.apiKeysEnabled')
            }}</span>
            <div class="mt-2">
              <Badge
                :variant="quota.apiKeysEnabled ? 'secondary' : 'outline'"
                :class="
                  quota.apiKeysEnabled
                    ? 'border-green-500/50 bg-green-500/10 text-green-600'
                    : 'text-muted-foreground'
                "
              >
                <Check
                  v-if="quota.apiKeysEnabled"
                  class="mr-1 h-3 w-3"
                />
                <X
                  v-else
                  class="mr-1 h-3 w-3"
                />
                {{ quota.apiKeysEnabled ? t('admin.common.enabled') : t('admin.common.disabled') }}
              </Badge>
            </div>
          </div>
        </div>

        <Separator class="my-6" />

        <div class="space-y-4">
          <div class="flex items-center justify-between">
            <h4 class="text-sm font-medium">
              {{ t('admin.organizations.quota.pluginQuotas') }}
            </h4>
            <Button
              variant="outline"
              size="sm"
              @click="emit('openAddPlugin')"
            >
              <Plus class="mr-1 h-4 w-4" />
              {{ t('admin.organizations.quota.addPlugin') }}
            </Button>
          </div>

          <div
            v-if="quota.plugins.length === 0"
            class="text-muted-foreground rounded-lg border border-dashed py-8 text-center text-sm"
          >
            <Package class="mx-auto mb-2 h-8 w-8 opacity-50" />
            <p>{{ t('admin.organizations.quota.noPlugins') }}</p>
            <p class="mt-1 text-xs">
              {{ t('admin.organizations.quota.noPluginsHint') }}
            </p>
          </div>
          <div
            v-else
            class="rounded-md border"
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{{ t('admin.organizations.quota.plugin') }}</TableHead>
                  <TableHead>{{ t('admin.organizations.quota.enabled') }}</TableHead>
                  <TableHead>{{ t('admin.organizations.quota.provisioned') }}</TableHead>
                  <TableHead class="w-12" />
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow
                  v-for="plugin in quota.plugins"
                  :key="plugin.id"
                >
                  <TableCell>
                    <div class="flex items-center gap-3">
                      <Avatar class="size-8 rounded-lg border">
                        <AvatarImage
                          v-if="getPluginIconUrl(plugin.pluginId)"
                          :src="getPluginIconUrl(plugin.pluginId)!"
                          :alt="getPluginName(plugin.pluginId)"
                        />
                        <AvatarFallback class="rounded-lg text-xs font-semibold">
                          {{ getPluginInitials(plugin.pluginId) }}
                        </AvatarFallback>
                      </Avatar>
                      <span class="font-medium">{{ getPluginName(plugin.pluginId) }}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Switch
                      :model-value="plugin.isProvisioned"
                      :disabled="isUpdating"
                      @update:model-value="emit('togglePlugin', plugin)"
                    />
                  </TableCell>
                  <TableCell>
                    <Badge
                      :variant="plugin.provisionedAt ? 'secondary' : 'outline'"
                      :class="
                        plugin.provisionedAt
                          ? 'border-green-500/50 bg-green-500/10 text-green-600'
                          : 'text-muted-foreground'
                      "
                    >
                      {{ plugin.provisionedAt ? t('admin.common.yes') : t('admin.common.no') }}
                    </Badge>
                  </TableCell>
                  <TableCell class="text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      class="h-8 w-8 text-red-500 hover:text-red-600"
                      @click="emit('openDeletePlugin', plugin)"
                    >
                      <Trash2 class="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </div>
      </template>
    </CardContent>
  </Card>
</template>
