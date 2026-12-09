<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Card, CardContent } from '@/components/ui/card';
import { ThemeSelector, LanguageSelector } from '@/components/settings';
import { useSettings } from '@/composables/useSettings';

const { t } = useI18n();
const { user, themeLoading, languageLoading, handleThemeChange, handleLanguageChange } =
  useSettings();
</script>

<template>
  <Card>
    <CardContent class="divide-y">
      <div
        class="flex flex-col gap-3 pb-6 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
      >
        <p class="text-sm font-medium">
          {{ t('settings.appearance.theme.title') }}
        </p>
        <ThemeSelector
          :current-theme="user?.theme ?? 'system'"
          :is-loading="themeLoading"
          @change="handleThemeChange"
        />
      </div>
      <div
        class="flex flex-col gap-3 pt-6 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
      >
        <p class="text-sm font-medium">
          {{ t('settings.language.title') }}
        </p>
        <LanguageSelector
          :current-language="user?.language ?? 'en'"
          :is-loading="languageLoading"
          @change="handleLanguageChange"
        />
      </div>
    </CardContent>
  </Card>
</template>
