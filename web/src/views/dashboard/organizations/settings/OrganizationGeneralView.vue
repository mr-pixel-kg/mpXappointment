<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { GeneralForm } from '@/components/organizations';
import { useOrganizationSettings } from '@/composables/useOrganizationSettings';

const { t } = useI18n();
const { generalCurrentValues, updateLoading, handleGeneralUpdate } = useOrganizationSettings();
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ t('organizations.settings.generalForm.title') }}</CardTitle>
      <CardDescription>
        {{ t('organizations.settings.generalForm.description') }}
      </CardDescription>
    </CardHeader>
    <CardContent>
      <GeneralForm
        :current-values="generalCurrentValues"
        :is-loading="updateLoading"
        @submit="handleGeneralUpdate"
      />
    </CardContent>
  </Card>
</template>
