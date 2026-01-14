<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { storeToRefs } from 'pinia';
import { Plus } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import { FormGrid, CreateFormDialog } from '@/components/forms';
import { useForms } from '@/composables/useForms';
import { useOrganizationStore } from '@/stores/organization.store';
import type { CreateFormDto, FormResponseDto } from '@/types';

const { t } = useI18n();
const router = useRouter();
const organizationStore = useOrganizationStore();
const { currentOrganizationSlug } = storeToRefs(organizationStore);

const {
  forms,
  formsMeta,
  formsQuery,
  formsSearchInput,
  formsLoading,
  createLoading,
  fetchForms,
  setFormsPage,
  setFormsPageSize,
  setFormsFilter,
  handleCreateForm,
} = useForms();

const showCreateDialog = ref(false);

onMounted(() => {
  fetchForms();
});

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
  });
}
</script>

<template>
  <div class="space-y-6">
    <PageHeader :title="t('forms.title')" :description="t('forms.description')">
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
      :query="formsQuery"
      :is-loading="formsLoading"
      :search-value="formsSearchInput"
      @update:search-value="(v) => (formsSearchInput = v)"
      @page-change="setFormsPage"
      @page-size-change="setFormsPageSize"
      @filter-change="setFormsFilter"
      @form-click="handleFormClick"
    />

    <CreateFormDialog
      :open="showCreateDialog"
      :loading="createLoading"
      @update:open="(v) => (showCreateDialog = v)"
      @submit="handleCreate"
    />
  </div>
</template>
