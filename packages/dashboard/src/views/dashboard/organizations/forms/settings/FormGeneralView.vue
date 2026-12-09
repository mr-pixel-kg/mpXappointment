<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { storeToRefs } from 'pinia';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FormGeneralForm, FormDangerZone, FormBrowserTabForm } from '@/components/forms/settings';
import { useFormSettings } from '@/composables/useFormSettings';
import { useFormStore } from '@/stores/form.store';
import { useOrganizationStore } from '@/stores/organization.store';

const { t } = useI18n();
const formStore = useFormStore();
const { isOwner, isEditor, canLeave } = storeToRefs(formStore);
const { currentOrganization } = storeToRefs(useOrganizationStore());
const {
  currentForm,
  generalCurrentValues,
  updateLoading,
  deleteLoading,
  faviconLoading,
  handleGeneralUpdate,
  handleUploadFavicon,
  handleDeleteFavicon,
  handleDeleteForm,
  handleLeaveForm,
} = useFormSettings();
</script>

<template>
  <div class="space-y-6">
    <Card>
      <CardHeader>
        <CardTitle>{{ t('forms.settings.generalForm.title') }}</CardTitle>
      </CardHeader>
      <CardContent>
        <FormGeneralForm
          :current-values="generalCurrentValues"
          :is-owner="isOwner"
          :can-edit="isEditor"
          :is-loading="updateLoading"
          @submit="handleGeneralUpdate"
        />
      </CardContent>
    </Card>

    <Card>
      <CardHeader>
        <CardTitle>{{ t('forms.settings.browserTab.title') }}</CardTitle>
        <CardDescription>{{ t('forms.settings.browserTab.description') }}</CardDescription>
      </CardHeader>
      <CardContent>
        <FormBrowserTabForm
          :favicon-url="currentForm?.faviconUrl"
          :browser-title="generalCurrentValues.browserTitle"
          :form-name="generalCurrentValues.name"
          :organization-name="currentOrganization?.name"
          :favicon-loading="faviconLoading"
          :is-saving="updateLoading"
          :can-edit="isEditor"
          @upload="handleUploadFavicon"
          @delete-favicon="handleDeleteFavicon"
          @submit="handleGeneralUpdate"
        />
      </CardContent>
    </Card>

    <FormDangerZone
      :is-owner="isOwner"
      :can-leave="canLeave"
      :is-loading="deleteLoading"
      :form-name="generalCurrentValues.name"
      @delete="handleDeleteForm"
      @leave="handleLeaveForm"
    />
  </div>
</template>
