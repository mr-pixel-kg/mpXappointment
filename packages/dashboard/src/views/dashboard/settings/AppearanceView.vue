<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ThemeSelector, LanguageSelector } from '@/components/settings';
import { useSettings } from '@/composables/useSettings';

const { t } = useI18n();
const { user, themeLoading, languageLoading, handleThemeChange, handleLanguageChange } =
  useSettings();
</script>

<template>
  <div class="flex flex-col gap-6">
    <Card>
      <CardHeader>
        <CardTitle>{{ t('settings.appearance.theme.title') }}</CardTitle>
        <CardDescription>
          {{ t('settings.appearance.theme.description') }}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ThemeSelector
          :current-theme="user?.theme ?? 'system'"
          :is-loading="themeLoading"
          @change="handleThemeChange"
        />
      </CardContent>
    </Card>

    <Card>
      <CardHeader>
        <CardTitle>{{ t('settings.language.title') }}</CardTitle>
        <CardDescription>
          {{ t('settings.language.description') }}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <LanguageSelector
          :current-language="user?.language ?? 'en'"
          :is-loading="languageLoading"
          @change="handleLanguageChange"
        />
      </CardContent>
    </Card>
  </div>
</template>
