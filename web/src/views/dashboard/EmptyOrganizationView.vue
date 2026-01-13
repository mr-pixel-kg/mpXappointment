<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { FolderCode } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { CreateOrganizationDialog } from '@/components/organizations';
import { useOrganizations } from '@/composables/useOrganizations';
import { useOrganizationStore } from '@/stores/organization.store';
import { useRouter } from 'vue-router';
import type { CreateOrganizationDto } from '@/types';

const { t } = useI18n();
const router = useRouter();
const organizationStore = useOrganizationStore();

const dialogOpen = ref(false);
const { createLoading, handleCreateOrganization } = useOrganizations();

async function onCreateOrganization(data: CreateOrganizationDto) {
  const result = await handleCreateOrganization(data);
  if (result) {
    dialogOpen.value = false;
    await organizationStore.refreshOrganizations();
    await organizationStore.setCurrentById(result.id);
    router.push({
      name: 'organization-settings-general',
      params: { orgSlug: result.slug },
    });
  }
}
</script>

<template>
  <div class="flex h-full items-center justify-center">
    <Empty class="w-full max-w-md text-center">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <FolderCode />
        </EmptyMedia>
        <EmptyTitle>{{ t('organizations.empty.title') }}</EmptyTitle>
        <EmptyDescription>
          {{ t('organizations.empty.description') }}
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <div class="flex justify-center gap-2">
          <Button disabled>{{ t('organizations.empty.join') }}</Button>
          <Button variant="outline" @click="dialogOpen = true">
            {{ t('organizations.empty.create') }}
          </Button>
        </div>
      </EmptyContent>
    </Empty>

    <CreateOrganizationDialog
      v-model:open="dialogOpen"
      :loading="createLoading"
      @submit="onCreateOrganization"
    />
  </div>
</template>
