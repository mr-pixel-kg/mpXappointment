<script setup lang="ts">
import { computed, onMounted, watch } from 'vue';
import { useRoute, RouterView } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { storeToRefs } from 'pinia';
import { Hammer, Mail, Settings, Users } from 'lucide-vue-next';
import { PageHeader } from '@/components/ui/page-header';
import { BackButton } from '@/components/ui/back-button';
import { SettingsNav, SettingsSkeleton } from '@/components/settings-nav';
import { readReturnState, resolveBackTarget } from '@/composables/useReturnNavigation';
import { useFormStore } from '@/stores/form.store';

const { t } = useI18n();
const route = useRoute();
const formStore = useFormStore();
const { currentForm, isLoading } = storeToRefs(formStore);

const orgSlug = computed(() => route.params.orgSlug as string);
const formSlug = computed(() => route.params.formSlug as string);

const origin = readReturnState();
const originState = origin
  ? { returnTo: origin.returnTo, returnParams: origin.returnParams }
  : undefined;
const backTarget = computed(() =>
  resolveBackTarget(origin, { name: 'organization-forms', params: { orgSlug: orgSlug.value } }),
);

const tabIcons = { general: Settings, builder: Hammer, members: Users, emails: Mail };

const navItems = computed(() =>
  (['general', 'builder', 'members', 'emails'] as const).map((tab) => ({
    label: t(`forms.settings.tabs.${tab}`),
    icon: tabIcons[tab],
    to: {
      name: `form-settings-${tab}`,
      params: { orgSlug: orgSlug.value, formSlug: formSlug.value },
      state: originState,
    },
  })),
);

async function loadForm() {
  if (formSlug.value) {
    await formStore.setCurrentBySlug(formSlug.value);
  }
}

onMounted(() => {
  loadForm();
});

watch(formSlug, () => {
  loadForm();
});
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center gap-4">
      <BackButton :to="backTarget" />
      <PageHeader :title="currentForm?.name ?? t('forms.settings.title')" />
    </div>

    <SettingsNav :items="navItems" />

    <RouterView v-if="!isLoading && currentForm" />
    <SettingsSkeleton v-else-if="isLoading" />
  </div>
</template>
