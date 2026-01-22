<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LogoForm } from '@/components/organizations';
import { useOrganizationSettings } from '@/composables/useOrganizationSettings';
import { usePermissions } from '@/composables/usePermissions';

const { t } = useI18n();
const {
  currentOrganization,
  organizationInitials,
  logoLoading,
  handleLogoUpload,
  handleLogoDelete,
} = useOrganizationSettings();
const { canUpdateOrganization } = usePermissions();
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ t('organizations.settings.logoForm.title') }}</CardTitle>
      <CardDescription>
        {{ t('organizations.settings.logoForm.description') }}
      </CardDescription>
    </CardHeader>
    <CardContent>
      <LogoForm
        :current-logo="currentOrganization?.logo"
        :organization-initials="organizationInitials"
        :is-loading="logoLoading"
        :disabled="!canUpdateOrganization"
        @upload="handleLogoUpload"
        @delete="handleLogoDelete"
      />
    </CardContent>
  </Card>
</template>
