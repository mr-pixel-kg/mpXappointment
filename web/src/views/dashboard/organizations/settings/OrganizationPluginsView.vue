<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { storeToRefs } from 'pinia';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { PluginsManager } from '@/components/organizations';
import { useOrganizationStore } from '@/stores/organization.store';

const { t } = useI18n();
const organizationStore = useOrganizationStore();
const { currentOrganizationId } = storeToRefs(organizationStore);

const organizationId = computed(() => currentOrganizationId.value ?? '');
</script>

<template>
  <Card v-if="organizationId">
    <CardHeader>
      <CardTitle>{{ t('organizations.settings.pluginsManager.title') }}</CardTitle>
      <CardDescription>
        {{ t('organizations.settings.pluginsManager.description') }}
      </CardDescription>
    </CardHeader>
    <CardContent>
      <PluginsManager :organization-id="organizationId" />
    </CardContent>
  </Card>
</template>
