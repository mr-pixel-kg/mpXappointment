<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import type { FormResponseDto, OrganizationResponseDto } from '@/types';
import { formsApi } from '@/api/forms.api';
import { organizationsApi } from '@/api/organizations.api';
import { useAdminBreadcrumbStore } from '@/stores/adminBreadcrumb.store';
import { buildReturnState, useBackTarget } from '@/composables/useReturnNavigation';

import { PageHeader } from '@/components/ui/page-header';
import { BackButton } from '@/components/ui/back-button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  FormInfoCard,
  FormMembersCard,
  FormSchemaPreviewCard,
  FormActionsCard,
  EditFormDialog,
  DeleteFormDialog,
  AddFormMemberDialog,
} from '@/components/admin/forms';
import { AuditTable } from '@/components/admin/audit';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();

const adminBreadcrumbStore = useAdminBreadcrumbStore();
const { backTarget } = useBackTarget(() => ({ name: 'admin-forms' }));
const organizationId = route.params.organizationId as string;
const formId = route.params.formId as string;

const form = ref<FormResponseDto | null>(null);
const organization = ref<OrganizationResponseDto | null>(null);
const isLoading = ref(true);
const isUpdating = ref(false);

const showEditDialog = ref(false);
const showDeleteDialog = ref(false);
const showAddMemberDialog = ref(false);

const membersCardRef = ref<InstanceType<typeof FormMembersCard> | null>(null);

async function fetchData() {
  isLoading.value = true;
  try {
    const [formData, orgData] = await Promise.all([
      formsApi.findOne(organizationId, formId),
      organizationsApi.findOne(organizationId),
    ]);
    form.value = formData;
    organization.value = orgData;
    adminBreadcrumbStore.setLabel(formId, formData.name);
  } catch {
    toast.error(t('errors.generic'));
    await router.push({ name: 'admin-forms' });
  } finally {
    isLoading.value = false;
  }
}

async function handleDeleteForm() {
  isUpdating.value = true;
  try {
    await formsApi.delete(organizationId, formId);
    toast.success(t('admin.forms.delete.success'));
    await router.push({ name: 'admin-forms' });
  } catch {
    toast.error(t('admin.forms.delete.error'));
  } finally {
    isUpdating.value = false;
    showDeleteDialog.value = false;
  }
}

function handleFormUpdated() {
  fetchData();
}

function handleMemberAdded() {
  membersCardRef.value?.fetchMembers();
}

const organizationName = computed(() => organization.value?.name || organizationId);

onMounted(fetchData);
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center gap-4">
      <BackButton :to="backTarget" />
      <PageHeader
        :title="isLoading ? t('common.status.loading') : form?.name || t('admin.forms.title')"
        :description="t('admin.forms.detail.description')"
      />
    </div>

    <div
      v-if="isLoading"
      class="space-y-6"
    >
      <div class="grid gap-6 md:grid-cols-2">
        <Skeleton class="h-64 w-full" />
        <Skeleton class="h-64 w-full" />
      </div>
      <Skeleton class="h-48 w-full" />
    </div>

    <template v-else-if="form">
      <FormInfoCard
        :form="form"
        :organization-id="organizationId"
        :organization-name="organizationName"
        @open-edit="showEditDialog = true"
      />

      <FormMembersCard
        ref="membersCardRef"
        :organization-id="organizationId"
        :form-id="formId"
        @open-add-member="showAddMemberDialog = true"
      />

      <FormSchemaPreviewCard
        :organization-id="organizationId"
        :form-id="formId"
      />

      <AuditTable
        :form-id="formId"
        :title="t('admin.audit.title')"
        :description="t('admin.audit.description')"
        :default-page-size="10"
        :show-export="false"
        :show-form-filter="false"
        :show-organization-filter="false"
        :show-calendar-filter="false"
        :show-resource-type-filter="false"
        @row-click="
          (log) =>
            router.push({
              name: 'admin-audit-detail',
              params: { auditLogId: log.id },
              state: buildReturnState(route),
            })
        "
      />

      <FormActionsCard
        :form="form"
        :is-updating="isUpdating"
        @open-delete="showDeleteDialog = true"
      />
    </template>

    <EditFormDialog
      v-model:open="showEditDialog"
      :form="form"
      :organization-id="organizationId"
      @updated="handleFormUpdated"
    />

    <DeleteFormDialog
      v-model:open="showDeleteDialog"
      :form="form"
      :is-updating="isUpdating"
      @confirm="handleDeleteForm"
      @cancel="showDeleteDialog = false"
    />

    <AddFormMemberDialog
      v-model:open="showAddMemberDialog"
      :organization-id="organizationId"
      :form-id="formId"
      @added="handleMemberAdded"
    />
  </div>
</template>
