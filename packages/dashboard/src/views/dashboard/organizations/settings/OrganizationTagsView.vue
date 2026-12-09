<script setup lang="ts">
import { onMounted, computed } from 'vue';
import { storeToRefs } from 'pinia';
import { Card, CardContent } from '@/components/ui/card';
import { TagsManager } from '@/components/organizations';
import { useTags } from '@/composables/useTags';
import { useOrganizationStore } from '@/stores/organization.store';
import type { UpdateTagItemDto } from '@/types';

const organizationStore = useOrganizationStore();
const { isOwner, isAdmin } = storeToRefs(organizationStore);

const { tags, tagsLoading, fetchTags, handleUpdateTags } = useTags();

const canManage = computed(() => isOwner.value || isAdmin.value);

async function handleSave(updatedTags: UpdateTagItemDto[]) {
  await handleUpdateTags({ tags: updatedTags });
}

onMounted(() => {
  fetchTags();
});
</script>

<template>
  <Card>
    <CardContent>
      <TagsManager
        :tags="tags"
        :is-loading="tagsLoading"
        :can-manage="canManage"
        @save="handleSave"
      />
    </CardContent>
  </Card>
</template>
