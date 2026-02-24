<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { storeToRefs } from 'pinia';
import { AlertTriangle } from 'lucide-vue-next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FormGeneralForm, FormDangerZone, FormFaviconForm } from '@/components/forms/settings';
import { useFormSettings } from '@/composables/useFormSettings';
import { useFormStore } from '@/stores/form.store';

const { t } = useI18n();
const formStore = useFormStore();
const { isOwner } = storeToRefs(formStore);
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
    <Card class="overflow-visible">
      <CardHeader>
        <CardTitle>{{ t('forms.settings.favicon.title') }}</CardTitle>
        <CardDescription>
          {{ t('forms.settings.favicon.description') }}
        </CardDescription>
      </CardHeader>
      <CardContent class="overflow-visible">
        <FormFaviconForm
          :current-favicon-url="currentForm?.faviconUrl"
          :browser-title="currentForm?.browserTitle || currentForm?.name"
          :is-loading="faviconLoading"
          :disabled="!isOwner"
          @upload="handleUploadFavicon"
          @delete="handleDeleteFavicon"
        />
      </CardContent>
    </Card>

    <Card>
      <CardHeader>
        <CardTitle>{{ t('forms.settings.generalForm.title') }}</CardTitle>
        <CardDescription>
          {{ t('forms.settings.generalForm.cardDescription') }}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <FormGeneralForm
          :current-values="generalCurrentValues"
          :is-owner="isOwner"
          :is-loading="updateLoading"
          @submit="handleGeneralUpdate"
        />
      </CardContent>
    </Card>

    <Card class="border-destructive/50">
      <CardHeader>
        <CardTitle class="text-destructive flex items-center gap-2">
          <AlertTriangle class="h-5 w-5" />
          {{ t('forms.settings.dangerZone.title') }}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <FormDangerZone
          :is-owner="isOwner"
          :is-loading="deleteLoading"
          :form-name="generalCurrentValues.name"
          @delete="handleDeleteForm"
          @leave="handleLeaveForm"
        />
      </CardContent>
    </Card>
  </div>
</template>
