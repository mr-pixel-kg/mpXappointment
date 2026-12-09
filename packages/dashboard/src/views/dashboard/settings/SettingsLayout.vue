<script setup lang="ts">
import { computed } from 'vue';
import { RouterView } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Lock, Palette, User } from 'lucide-vue-next';
import { PageHeader } from '@/components/ui/page-header';
import { SettingsNav } from '@/components/settings-nav';

const { t } = useI18n();

const navItems = computed(() => [
  { label: t('navigation.profile'), to: { name: 'settings-profile' }, icon: User },
  { label: t('navigation.appearance'), to: { name: 'settings-appearance' }, icon: Palette },
  { label: t('navigation.security'), to: { name: 'settings-security' }, icon: Lock },
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader :title="t('settings.title')" />
    <SettingsNav :items="navItems" />
    <RouterView />
  </div>
</template>
