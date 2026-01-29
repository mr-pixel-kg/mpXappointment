<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { ArrowLeft } from 'lucide-vue-next';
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

import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  AddPluginDialog,
  DeletePluginDialog,
  DeleteQuotaDialog,
  OrganizationInfoCard,
  OrganizationQuotaCard,
  OrganizationStatsCard,
  QuotaFormDialog,
} from '@/components/admin/organizations';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();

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

const quotaFormMode = ref<'create' | 'edit'>('create');
const quotaFormInitialData = ref<CreateQuotaDto>({
  maxUsers: 10,
  maxCalendars: 5,
  maxForms: 5,
  isActive: true,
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
    toast.success('Quota created successfully');
    showCreateQuotaDialog.value = false;
  } catch {
    toast.error('Failed to create quota');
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
    };
    quota.value = await organizationsApi.updateQuota(organizationId, updateDto);
    toast.success('Quota updated successfully');
    showEditQuotaDialog.value = false;
  } catch {
    toast.error('Failed to update quota');
  } finally {
    isUpdating.value = false;
  }
}

async function handleDeleteQuota() {
  isUpdating.value = true;
  try {
    await organizationsApi.deleteQuota(organizationId);
    quota.value = null;
    toast.success('Quota deleted successfully');
    showDeleteQuotaDialog.value = false;
  } catch {
    toast.error('Failed to delete quota');
  } finally {
    isUpdating.value = false;
  }
}

async function handleAddPluginQuota(pluginId: string, isEnabled: boolean) {
  isUpdating.value = true;
  try {
    await organizationsApi.addPluginQuota(organizationId, {
      pluginId,
      isEnabled,
    });

    quota.value = await organizationsApi.getQuota(organizationId);
    toast.success('Plugin quota added successfully');
    showAddPluginDialog.value = false;
  } catch {
    toast.error('Failed to add plugin quota');
  } finally {
    isUpdating.value = false;
  }
}

async function handleTogglePluginQuota(plugin: PluginQuotaResponseDto) {
  isUpdating.value = true;
  try {
    await organizationsApi.updatePluginQuota(organizationId, plugin.id, {
      isEnabled: !plugin.isEnabled,
    });

    quota.value = await organizationsApi.getQuota(organizationId);
    toast.success('Plugin quota updated successfully');
  } catch {
    toast.error('Failed to update plugin quota');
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
    toast.success('Plugin quota removed successfully');
    showDeletePluginDialog.value = false;
    pluginToDelete.value = null;
  } catch {
    toast.error('Failed to remove plugin quota');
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
    };
    showEditQuotaDialog.value = true;
  }
}

function openDeletePluginDialog(plugin: PluginQuotaResponseDto) {
  pluginToDelete.value = plugin;
  showDeletePluginDialog.value = true;
}

onMounted(fetchOrganization);
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center gap-4">
      <Button variant="ghost" size="icon" @click="router.push({ name: 'admin-organizations' })">
        <ArrowLeft class="h-4 w-4" />
      </Button>
      <PageHeader
        :title="isLoading ? 'Loading...' : organization?.name || 'Organization'"
        description="Organization details and management"
      />
    </div>

    <div v-if="isLoading" class="space-y-6">
      <div class="grid gap-6 md:grid-cols-2">
        <Skeleton class="h-64 w-full" />
        <Skeleton class="h-64 w-full" />
      </div>
      <Skeleton class="h-48 w-full" />
    </div>

    <template v-else-if="organization">
      <div class="grid gap-6 md:grid-cols-2">
        <OrganizationInfoCard :organization="organization" />
        <OrganizationStatsCard :stats="stats" :quota="quota" />
      </div>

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
  </div>
</template>
