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
import { AddOrganizationDialog } from '@/components/organizations';
import { useOrganizationStore } from '@/stores/organization.store';
import { useRouter } from 'vue-router';
import type { OrganizationResponseDto, MemberResponseDto } from '@/types';

const { t } = useI18n();
const router = useRouter();
const organizationStore = useOrganizationStore();

const dialogOpen = ref(false);
const selectedTab = ref<'create' | 'join'>('create');

function openCreateDialog() {
  selectedTab.value = 'create';
  dialogOpen.value = true;
}

function openJoinDialog() {
  selectedTab.value = 'join';
  dialogOpen.value = true;
}

async function onOrganizationCreated(organization: OrganizationResponseDto) {
  await organizationStore.refreshOrganizations();
  await organizationStore.setCurrentById(organization.id);
  await router.push({
    name: 'organization-settings-general',
    params: { orgSlug: organization.slug },
  });
}

async function onOrganizationJoined(membership: MemberResponseDto) {
  await organizationStore.refreshOrganizations();
  await organizationStore.setCurrentById(membership.organizationId);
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
          <Button @click="openJoinDialog">
            {{ t('organizations.empty.join') }}
          </Button>
          <Button
            variant="outline"
            @click="openCreateDialog"
          >
            {{ t('organizations.empty.create') }}
          </Button>
        </div>
      </EmptyContent>
    </Empty>

    <AddOrganizationDialog
      v-model:open="dialogOpen"
      :default-tab="selectedTab"
      @created="onOrganizationCreated"
      @joined="onOrganizationJoined"
    />
  </div>
</template>
