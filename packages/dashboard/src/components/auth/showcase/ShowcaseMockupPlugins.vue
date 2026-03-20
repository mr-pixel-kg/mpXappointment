<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Search, Download, Dot } from 'lucide-vue-next';

const { t } = useI18n();

const plugins = [
  {
    nameKey: 'auth.showcase.mockup.plugins.microsoftCalendar',
    descKey: 'auth.showcase.mockup.plugins.microsoftCalendarDesc',
    icon: '/img/plugins/microsoft-calendar.svg',
    version: 'v1.2.0',
    authorKey: 'auth.showcase.mockup.plugins.microsoftAuthor',
    installed: true,
  },
  {
    nameKey: 'auth.showcase.mockup.plugins.googleCalendar',
    descKey: 'auth.showcase.mockup.plugins.googleCalendarDesc',
    icon: '/img/plugins/google-calendar.svg',
    version: 'v1.0.3',
    authorKey: 'auth.showcase.mockup.plugins.googleAuthor',
    installed: true,
  },
  {
    nameKey: 'auth.showcase.mockup.plugins.discord',
    descKey: 'auth.showcase.mockup.plugins.discordDesc',
    icon: '/img/plugins/discord.svg',
    version: 'v0.9.1',
    authorKey: 'auth.showcase.mockup.plugins.discordAuthor',
    installed: false,
  },
  {
    nameKey: 'auth.showcase.mockup.plugins.kerioExchange',
    descKey: 'auth.showcase.mockup.plugins.kerioExchangeDesc',
    icon: '/img/plugins/kerio-exchange.svg',
    version: 'v1.1.0',
    authorKey: 'auth.showcase.mockup.plugins.kerioAuthor',
    installed: false,
  },
];
</script>

<template>
  <div class="bg-background pointer-events-none flex h-full flex-col rounded-lg border shadow-sm">
    <div class="flex items-center gap-2 border-b px-3 py-2">
      <div class="flex gap-1.5">
        <div class="bg-destructive/60 size-2.5 rounded-full" />
        <div class="size-2.5 rounded-full bg-yellow-500/60" />
        <div class="size-2.5 rounded-full bg-green-500/60" />
      </div>
      <div class="text-foreground text-[10px] font-medium">
        {{ t('auth.showcase.mockup.plugins.title') }}
      </div>
    </div>

    <div class="flex items-center gap-1.5 border-b px-3 py-2">
      <div class="bg-muted flex flex-1 items-center gap-1.5 rounded px-2 py-1">
        <Search class="text-muted-foreground size-3 shrink-0" />
        <span class="text-muted-foreground text-[9px]">
          {{ t('auth.showcase.mockup.plugins.searchPlaceholder') }}
        </span>
      </div>
      <div class="bg-muted text-muted-foreground rounded px-2 py-1 text-[8px]">
        {{ t('auth.showcase.mockup.plugins.statusAll') }}
      </div>
      <div class="bg-muted text-muted-foreground rounded px-2 py-1 text-[8px]">
        {{ t('auth.showcase.mockup.plugins.installationAll') }}
      </div>
    </div>

    <div class="flex flex-1 flex-col gap-1.5 overflow-hidden p-3">
      <div
        v-for="plugin in plugins"
        :key="plugin.nameKey"
        class="hover:bg-muted/50 flex items-center gap-2.5 rounded-lg border p-2 transition-colors"
      >
        <img
          :src="plugin.icon"
          :alt="t(plugin.nameKey)"
          class="size-8 shrink-0 object-contain"
        >

        <div class="flex min-w-0 flex-1 flex-col gap-0.5">
          <div class="flex items-center gap-1.5">
            <span class="text-foreground truncate text-[9px] font-medium">
              {{ t(plugin.nameKey) }}
            </span>
            <span
              v-if="plugin.installed"
              class="text-foreground/70 shrink-0 rounded border px-1 py-px text-[7px]"
            >
              {{ t('auth.showcase.mockup.plugins.installed') }}
            </span>
            <span
              v-else
              class="text-muted-foreground shrink-0 rounded border border-dashed px-1 py-px text-[7px]"
            >
              {{ t('auth.showcase.mockup.plugins.available') }}
            </span>
          </div>
          <span class="text-muted-foreground truncate text-[8px]">
            {{ t(plugin.descKey) }}
          </span>
          <div class="text-muted-foreground flex items-center text-[7px]">
            <span class="font-mono">{{ plugin.version }}</span>
            <Dot class="size-3" />
            <span>{{ t(plugin.authorKey) }}</span>
          </div>
        </div>

        <div class="flex shrink-0 items-center">
          <template v-if="plugin.installed">
            <div
              class="bg-primary inline-flex h-[10px] w-[18px] shrink-0 items-center justify-end rounded-full px-[1px] shadow-xs"
            >
              <div class="bg-primary-foreground block size-[8px] rounded-full" />
            </div>
          </template>
          <template v-else>
            <div
              class="flex items-center gap-0.5 rounded border px-1.5 py-0.5 text-[7px] font-medium"
            >
              <Download class="size-2.5" />
              {{ t('auth.showcase.mockup.plugins.install') }}
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>
