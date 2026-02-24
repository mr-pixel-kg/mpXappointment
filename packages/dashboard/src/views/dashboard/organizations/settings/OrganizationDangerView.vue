<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DangerZone } from '@/components/organizations';
import { useOrganizationSettings } from '@/composables/useOrganizationSettings';
import { usePermissions } from '@/composables/usePermissions';

const { t } = useI18n();
const { currentOrganization, deleteLoading, handleDeleteOrganization } = useOrganizationSettings();
const { canDeleteOrganization } = usePermissions();
</script>

<template>
  <Card class="border-destructive/50">
    <CardHeader>
      <CardTitle class="text-destructive">
        {{ t('organizations.settings.dangerZone.title') }}
      </CardTitle>
      <CardDescription>
        {{ t('organizations.settings.dangerZone.description') }}
      </CardDescription>
    </CardHeader>
    <CardContent>
      <DangerZone
        :organization-name="currentOrganization?.name ?? ''"
        :is-loading="deleteLoading"
        :can-delete="canDeleteOrganization"
        @submit="handleDeleteOrganization"
      />
    </CardContent>
  </Card>
</template>
