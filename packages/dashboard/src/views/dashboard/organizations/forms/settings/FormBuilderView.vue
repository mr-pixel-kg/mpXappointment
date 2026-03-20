<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { storeToRefs } from 'pinia';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useFormStore } from '@/stores/form.store';
import { useOrganizationStore } from '@/stores/organization.store';
import { formsApi } from '@/api/forms.api';
import { toast } from 'vue-sonner';
import { FormBuilder } from '@/components/forms/builder';
import type { FormSchema } from '@/types';

const { t } = useI18n();
const formStore = useFormStore();
const organizationStore = useOrganizationStore();
const { currentForm } = storeToRefs(formStore);
const { currentOrganizationId } = storeToRefs(organizationStore);

const schema = ref<FormSchema | null>(null);
const isLoading = ref(false);
const isSaving = ref(false);

const formId = computed(() => currentForm.value?.id ?? '');

onMounted(async () => {
  await loadSchema();
});

async function loadSchema() {
  if (!currentOrganizationId.value || !formId.value) return;

  isLoading.value = true;
  try {
    const response = await formsApi.getSchema(currentOrganizationId.value, formId.value);
    const surveyJson = response.schema as FormSchema | { fields?: unknown[] } | null;
    if (surveyJson && 'steps' in surveyJson && Array.isArray(surveyJson.steps)) {
      schema.value = surveyJson;
    } else {
      schema.value = { steps: [] };
    }
  } catch {
    toast.error(t('forms.settings.builder.loadError'));
  } finally {
    isLoading.value = false;
  }
}

async function handleSave(newSchema: FormSchema) {
  if (!currentOrganizationId.value || !formId.value) return;

  isSaving.value = true;
  try {
    await formsApi.updateSchema(
      currentOrganizationId.value,
      formId.value,
      newSchema as unknown as Record<string, unknown>,
    );
    schema.value = newSchema;
    toast.success(t('forms.settings.builder.saveSuccess'));
  } catch {
    toast.error(t('forms.settings.builder.saveError'));
  } finally {
    isSaving.value = false;
  }
}
</script>

<template>
  <div class="space-y-6">
    <Card
      class="flex flex-col"
      style="min-height: calc(100vh - 280px)"
    >
      <CardHeader>
        <CardTitle>{{ t('forms.builder.title') }}</CardTitle>
        <CardDescription>
          {{ t('forms.builder.description') }}
        </CardDescription>
      </CardHeader>
      <CardContent class="flex-1">
        <div
          v-if="isLoading"
          class="space-y-4"
        >
          <div class="flex items-center justify-between">
            <Skeleton class="h-10 w-48" />
            <Skeleton class="h-10 w-32" />
          </div>
          <div class="bg-border h-px w-full" />
          <div
            class="flex gap-4"
            style="min-height: 300px"
          >
            <div class="w-1/3 space-y-3">
              <Skeleton class="h-12 w-full" />
              <Skeleton class="h-12 w-full" />
              <Skeleton class="h-12 w-full" />
              <Skeleton class="h-12 w-full" />
            </div>
            <div class="bg-border w-px" />
            <div class="flex-1 space-y-4">
              <Skeleton class="h-6 w-40" />
              <Skeleton class="h-4 w-64" />
              <div class="space-y-3">
                <Skeleton class="h-12 w-full" />
                <Skeleton class="h-12 w-full" />
                <Skeleton class="h-12 w-full" />
              </div>
            </div>
          </div>
        </div>
        <FormBuilder
          v-else
          :schema="schema"
          :is-loading="isSaving"
          @save="handleSave"
        />
      </CardContent>
    </Card>
  </div>
</template>
