<script setup lang="ts">
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { storeToRefs } from 'pinia';
import { Plus } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import { FormGrid, CreateFormDialog } from '@/components/forms';
import { useForms } from '@/composables/useForms';
import { useOrganizationStore } from '@/stores/organization.store';
import { buildReturnState } from '@/composables/useReturnNavigation';
import type { CreateFormDto, FormResponseDto } from '@/types';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const organizationStore = useOrganizationStore();
const { currentOrganizationSlug } = storeToRefs(organizationStore);

const {
  forms,
  formsMeta,
  formsSearchInput,
  formsLoading,
  createLoading,
  setFormsPage,
  setFormsPageSize,
  setFormsFilter,
  handleCreateForm,
} = useForms();

const showCreateDialog = ref(false);

async function handleCreate(data: CreateFormDto) {
  const result = await handleCreateForm(data);
  if (result) {
    showCreateDialog.value = false;
  }
}

function handleFormClick(form: FormResponseDto) {
  if (!currentOrganizationSlug.value) return;
  router.push({
    name: 'form-settings-general',
    params: {
      orgSlug: currentOrganizationSlug.value,
      formSlug: form.slug,
    },
    state: buildReturnState(route),
  });
}
</script>

<template>
  <div class="space-y-6">
    <PageHeader :title="t('forms.title')">
      <template #actions>
        <Button @click="showCreateDialog = true">
          <Plus class="mr-2 h-4 w-4" />
          {{ t('forms.createButton') }}
        </Button>
      </template>
    </PageHeader>

    <FormGrid
      :forms="forms"
      :meta="formsMeta"
      :is-loading="formsLoading"
      :search-value="formsSearchInput"
      @update:search-value="(v) => (formsSearchInput = v)"
      @page-change="setFormsPage"
      @page-size-change="setFormsPageSize"
      @filter-change="setFormsFilter"
      @form-click="handleFormClick"
    >
      <template #empty-action>
        <Button @click="showCreateDialog = true">
          <Plus />
          {{ t('forms.createButton') }}
        </Button>
      </template>
    </FormGrid>

    <CreateFormDialog
      :open="showCreateDialog"
      :loading="createLoading"
      @update:open="(v) => (showCreateDialog = v)"
      @submit="handleCreate"
    />
  </div>
</template>
