<script setup lang="ts">
import { computed } from 'vue';
import { storeToRefs } from 'pinia';
import { Card, CardContent } from '@/components/ui/card';
import { PluginsManager } from '@/components/organizations';
import { useOrganizationStore } from '@/stores/organization.store';
import { usePermissions } from '@/composables/usePermissions';

const organizationStore = useOrganizationStore();
const { currentOrganizationId } = storeToRefs(organizationStore);
const { canManagePlugins } = usePermissions();

const organizationId = computed(() => currentOrganizationId.value ?? '');
</script>

<template>
  <Card v-if="organizationId">
    <CardContent>
      <PluginsManager
        :organization-id="organizationId"
        :can-manage="canManagePlugins"
      />
    </CardContent>
  </Card>
</template>
