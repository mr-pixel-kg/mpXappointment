<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import type {
  CreateQuotaDto,
  OrganizationResponseDto,
  OrganizationStatsResponseDto,
  PluginListItemDto,
  PluginQuotaResponseDto,
  QuotaResponseDto,
  UpdateQuotaDto,
} from '@/types';
import { organizationsApi } from '@/api/organizations.api';
import { organizationPluginsApi } from '@/api/plugins.api';
import { useAdminBreadcrumbStore } from '@/stores/adminBreadcrumb.store';

import { buildReturnState, useBackTarget } from '@/composables/useReturnNavigation';
import { PageHeader } from '@/components/ui/page-header';
import { BackButton } from '@/components/ui/back-button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  AddPluginDialog,
  DeletePluginDialog,
  DeleteQuotaDialog,
  OrganizationInfoCard,
  OrganizationQuotaCard,
  OrganizationStatsCard,
  OrganizationMembersCard,
  OrganizationCalendarsCard,
  OrganizationFormsCard,
  OrganizationActionsCard,
  QuotaFormDialog,
  DeleteOrganizationDialog,
  EditOrganizationDialog,
  AddOrganizationMemberDialog,
  AddDirectMemberDialog,
} from '@/components/admin/organizations';
import { CreateCalendarDialog } from '@/components/admin/calendars';
import { CreateFormDialog } from '@/components/admin/forms';
import { AuditTable } from '@/components/admin/audit';
import { RedirectsCard } from '@/components/admin/redirects';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const { backTarget } = useBackTarget(() => ({ name: 'admin-organizations' }));

const adminBreadcrumbStore = useAdminBreadcrumbStore();
const organizationId = route.params.organizationId as string;
const organization = ref<OrganizationResponseDto | null>(null);
const stats = ref<OrganizationStatsResponseDto | null>(null);
const quota = ref<QuotaResponseDto | null>(null);
const plugins = ref<PluginListItemDto[]>([]);
const isLoading = ref(true);
const isUpdating = ref(false);

const showCreateQuotaDialog = ref(false);
const showEditQuotaDialog = ref(false);
const showDeleteQuotaDialog = ref(false);
const showAddPluginDialog = ref(false);
const showDeletePluginDialog = ref(false);
const pluginToDelete = ref<PluginQuotaResponseDto | null>(null);
const showDeleteOrgDialog = ref(false);
const showEditOrgDialog = ref(false);
const showInviteMemberDialog = ref(false);
const showAddMemberDialog = ref(false);
const showCreateCalendarDialog = ref(false);
const showCreateFormDialog = ref(false);
const calendarsRefreshKey = ref(0);
const formsRefreshKey = ref(0);

const quotaFormMode = ref<'create' | 'edit'>('create');
const quotaFormInitialData = ref<CreateQuotaDto>({
  maxUsers: 10,
  maxCalendars: 5,
  maxForms: 5,
  isActive: true,
  apiKeysEnabled: false,
});

async function fetchOrganization() {
  isLoading.value = true;
  try {
    const [org, statsData, quotaData, pluginsData] = await Promise.all([
      organizationsApi.findOne(organizationId),
      organizationsApi.getStats(organizationId),
      organizationsApi.getQuota(organizationId),
      organizationPluginsApi.getAll(organizationId),
    ]);
    organization.value = org;
    stats.value = statsData;
    quota.value = quotaData || null;
    plugins.value = pluginsData;
    adminBreadcrumbStore.setLabel(organizationId, org.name);
  } catch {
    toast.error(t('errors.generic'));
    await router.push({ name: 'admin-organizations' });
  } finally {
    isLoading.value = false;
  }
}

async function handleCreateQuota(data: CreateQuotaDto) {
  isUpdating.value = true;
  try {
    quota.value = await organizationsApi.createQuota(organizationId, data);
    toast.success(t('admin.organizations.quotaMessages.createSuccess'));
    showCreateQuotaDialog.value = false;
  } catch {
    toast.error(t('admin.organizations.quotaMessages.createError'));
  } finally {
    isUpdating.value = false;
  }
}

async function handleUpdateQuota(data: CreateQuotaDto) {
  isUpdating.value = true;
  try {
    const updateDto: UpdateQuotaDto = {
      maxUsers: data.maxUsers,
      maxCalendars: data.maxCalendars,
      maxForms: data.maxForms,
      isActive: data.isActive,
      apiKeysEnabled: data.apiKeysEnabled,
    };
    quota.value = await organizationsApi.updateQuota(organizationId, updateDto);
    toast.success(t('admin.organizations.quotaMessages.updateSuccess'));
    showEditQuotaDialog.value = false;
  } catch {
    toast.error(t('admin.organizations.quotaMessages.updateError'));
  } finally {
    isUpdating.value = false;
  }
}

async function handleDeleteQuota() {
  isUpdating.value = true;
  try {
    await organizationsApi.deleteQuota(organizationId);
    quota.value = null;
    toast.success(t('admin.organizations.quotaMessages.deleteSuccess'));
    showDeleteQuotaDialog.value = false;
  } catch {
    toast.error(t('admin.organizations.quotaMessages.deleteError'));
  } finally {
    isUpdating.value = false;
  }
}

async function handleAddPluginQuota(pluginId: string, isProvisioned: boolean) {
  isUpdating.value = true;
  try {
    await organizationsApi.addPluginQuota(organizationId, {
      pluginId,
      isProvisioned,
    });

    quota.value = await organizationsApi.getQuota(organizationId);
    toast.success(t('admin.organizations.pluginMessages.addSuccess'));
    showAddPluginDialog.value = false;
  } catch {
    toast.error(t('admin.organizations.pluginMessages.addError'));
  } finally {
    isUpdating.value = false;
  }
}

async function handleTogglePluginQuota(plugin: PluginQuotaResponseDto) {
  isUpdating.value = true;
  try {
    await organizationsApi.updatePluginQuota(organizationId, plugin.id, {
      isProvisioned: !plugin.isProvisioned,
    });

    quota.value = await organizationsApi.getQuota(organizationId);
    toast.success(t('admin.organizations.pluginMessages.updateSuccess'));
  } catch {
    toast.error(t('admin.organizations.pluginMessages.updateError'));
  } finally {
    isUpdating.value = false;
  }
}

async function handleDeletePluginQuota() {
  if (!pluginToDelete.value) return;

  isUpdating.value = true;
  try {
    await organizationsApi.removePluginQuota(organizationId, pluginToDelete.value.id);

    quota.value = await organizationsApi.getQuota(organizationId);
    toast.success(t('admin.organizations.pluginMessages.removeSuccess'));
    showDeletePluginDialog.value = false;
    pluginToDelete.value = null;
  } catch {
    toast.error(t('admin.organizations.pluginMessages.removeError'));
  } finally {
    isUpdating.value = false;
  }
}

function openCreateQuotaDialog() {
  quotaFormMode.value = 'create';
  quotaFormInitialData.value = {
    maxUsers: 10,
    maxCalendars: 5,
    maxForms: 5,
    isActive: true,
    apiKeysEnabled: false,
  };
  showCreateQuotaDialog.value = true;
}

function openEditQuotaDialog() {
  if (quota.value) {
    quotaFormMode.value = 'edit';
    quotaFormInitialData.value = {
      maxUsers: quota.value.maxUsers,
      maxCalendars: quota.value.maxCalendars,
      maxForms: quota.value.maxForms,
      isActive: quota.value.isActive,
      apiKeysEnabled: quota.value.apiKeysEnabled,
    };
    showEditQuotaDialog.value = true;
  }
}

function openDeletePluginDialog(plugin: PluginQuotaResponseDto) {
  pluginToDelete.value = plugin;
  showDeletePluginDialog.value = true;
}

async function handleDeleteOrganization() {
  isUpdating.value = true;
  try {
    await organizationsApi.delete(organizationId);
    toast.success(t('admin.organizations.delete.success'));
    await router.push({ name: 'admin-organizations' });
  } catch {
    toast.error(t('admin.organizations.delete.error'));
  } finally {
    isUpdating.value = false;
    showDeleteOrgDialog.value = false;
  }
}

onMounted(fetchOrganization);
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center gap-4">
      <BackButton :to="backTarget" />
      <PageHeader
        :title="
          isLoading
            ? t('common.status.loading')
            : organization?.name || t('admin.organizations.title')
        "
        :description="t('admin.organizations.detail.description')"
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

    <template v-else-if="organization">
      <div class="grid gap-6 md:grid-cols-2">
        <OrganizationInfoCard
          :organization="organization"
          @open-edit="showEditOrgDialog = true"
          @updated="fetchOrganization"
        />
        <OrganizationStatsCard
          :stats="stats"
          :quota="quota"
        />
      </div>

      <OrganizationMembersCard
        :organization-id="organizationId"
        @open-invite-member="showInviteMemberDialog = true"
        @open-add-member="showAddMemberDialog = true"
        @ownership-transferred="fetchOrganization"
      />

      <div class="grid gap-6 md:grid-cols-2">
        <OrganizationCalendarsCard
          :key="calendarsRefreshKey"
          :organization-id="organizationId"
          @open-create-calendar="showCreateCalendarDialog = true"
        />
        <OrganizationFormsCard
          :key="formsRefreshKey"
          :organization-id="organizationId"
          @open-create-form="showCreateFormDialog = true"
        />
      </div>

      <RedirectsCard
        :key="organization.slug"
        :organization-id="organizationId"
        :organization-slug="organization.slug"
      />

      <OrganizationQuotaCard
        :quota="quota"
        :is-updating="isUpdating"
        :plugins="plugins"
        @open-create-quota="openCreateQuotaDialog"
        @open-edit-quota="openEditQuotaDialog"
        @open-delete-quota="showDeleteQuotaDialog = true"
        @open-add-plugin="showAddPluginDialog = true"
        @toggle-plugin="handleTogglePluginQuota"
        @open-delete-plugin="openDeletePluginDialog"
      />

      <AuditTable
        :organization-id="organizationId"
        :title="t('admin.audit.title')"
        :description="t('admin.audit.description')"
        :default-page-size="10"
        :show-export="false"
        :show-organization-filter="false"
        @row-click="
          (log) =>
            router.push({
              name: 'admin-audit-detail',
              params: { auditLogId: log.id },
              state: buildReturnState(route),
            })
        "
      />

      <OrganizationActionsCard
        :organization="organization"
        :is-updating="isUpdating"
        @open-delete="showDeleteOrgDialog = true"
      />
    </template>

    <QuotaFormDialog
      v-model:open="showCreateQuotaDialog"
      mode="create"
      :initial-data="quotaFormInitialData"
      :is-updating="isUpdating"
      @submit="handleCreateQuota"
      @cancel="showCreateQuotaDialog = false"
    />

    <QuotaFormDialog
      v-model:open="showEditQuotaDialog"
      mode="edit"
      :initial-data="quotaFormInitialData"
      :is-updating="isUpdating"
      @submit="handleUpdateQuota"
      @cancel="showEditQuotaDialog = false"
    />

    <AddPluginDialog
      v-model:open="showAddPluginDialog"
      :organization-id="organizationId"
      :is-loading="isUpdating"
      @submit="handleAddPluginQuota"
    />

    <DeleteQuotaDialog
      v-model:open="showDeleteQuotaDialog"
      :is-updating="isUpdating"
      @confirm="handleDeleteQuota"
      @cancel="showDeleteQuotaDialog = false"
    />

    <DeletePluginDialog
      v-model:open="showDeletePluginDialog"
      :plugin-id="pluginToDelete?.pluginId ?? null"
      :is-updating="isUpdating"
      @confirm="handleDeletePluginQuota"
      @cancel="
        showDeletePluginDialog = false;
        pluginToDelete = null;
      "
    />

    <DeleteOrganizationDialog
      v-model:open="showDeleteOrgDialog"
      :organization="organization"
      :is-deleting="isUpdating"
      @confirm="handleDeleteOrganization"
      @cancel="showDeleteOrgDialog = false"
    />

    <EditOrganizationDialog
      v-model:open="showEditOrgDialog"
      :organization="organization"
      @updated="fetchOrganization"
    />

    <AddOrganizationMemberDialog
      v-model:open="showInviteMemberDialog"
      :organization-id="organizationId"
      @invited="fetchOrganization"
    />

    <AddDirectMemberDialog
      v-model:open="showAddMemberDialog"
      :organization-id="organizationId"
      @added="fetchOrganization"
    />

    <CreateCalendarDialog
      v-model:open="showCreateCalendarDialog"
      :organization-id="organizationId"
      @created="calendarsRefreshKey++"
    />

    <CreateFormDialog
      v-model:open="showCreateFormDialog"
      :organization-id="organizationId"
      @created="formsRefreshKey++"
    />
  </div>
</template>
