<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DangerZone, GeneralForm, LogoForm } from '@/components/organizations';
import { useOrganizationSettings } from '@/composables/useOrganizationSettings';
import { usePermissions } from '@/composables/usePermissions';

const { t } = useI18n();
const {
  currentOrganization,
  organizationInitials,
  generalCurrentValues,
  updateLoading,
  logoLoading,
  deleteLoading,
  handleGeneralUpdate,
  handleLogoUpload,
  handleLogoDelete,
  handleDeleteOrganization,
} = useOrganizationSettings();
const { canUpdateOrganization, canDeleteOrganization } = usePermissions();
</script>

<template>
  <div class="space-y-6">
    <Card>
      <CardHeader>
        <CardTitle>{{ t('organizations.settings.generalForm.title') }}</CardTitle>
      </CardHeader>
      <CardContent class="space-y-8">
        <LogoForm
          :current-logo="currentOrganization?.logo"
          :organization-initials="organizationInitials"
          :is-loading="logoLoading"
          :disabled="!canUpdateOrganization"
          @upload="handleLogoUpload"
          @delete="handleLogoDelete"
        />
        <GeneralForm
          :current-values="generalCurrentValues"
          :is-loading="updateLoading"
          :disabled="!canUpdateOrganization"
          @submit="handleGeneralUpdate"
        />
      </CardContent>
    </Card>

    <DangerZone
      v-if="canDeleteOrganization"
      :organization-name="currentOrganization?.name ?? ''"
      :is-loading="deleteLoading"
      @submit="handleDeleteOrganization"
    />
  </div>
</template>
