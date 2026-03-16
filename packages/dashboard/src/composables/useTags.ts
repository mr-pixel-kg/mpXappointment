import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { storeToRefs } from 'pinia';
import { tagsApi } from '@/api/tags.api';
import { useOrganizationStore } from '@/stores/organization.store';
import { getApiErrorMessage } from '@/utils/error';
import type { TagResponseDto, UpdateTagsDto, TagQueryDto } from '@/types';

export function useTags() {
  const { t } = useI18n();
  const organizationStore = useOrganizationStore();
  const { currentOrganizationId } = storeToRefs(organizationStore);

  const tags = ref<TagResponseDto[]>([]);
  const tagsLoading = ref(false);
  const updateLoading = ref(false);

  watch(currentOrganizationId, (newOrgId, oldOrgId) => {
    if (newOrgId && newOrgId !== oldOrgId) {
      tags.value = [];
      void fetchTags();
    }
  });

  async function fetchTags(query?: TagQueryDto) {
    if (!currentOrganizationId.value) return;

    tagsLoading.value = true;
    try {
      tags.value = await tagsApi.findAll(currentOrganizationId.value, query);
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('tags.messages.loadError')));
    } finally {
      tagsLoading.value = false;
    }
  }

  async function handleUpdateTags(payload: UpdateTagsDto): Promise<TagResponseDto[] | null> {
    if (!currentOrganizationId.value) return null;

    updateLoading.value = true;
    try {
      const updated = await tagsApi.update(currentOrganizationId.value, payload);
      tags.value = updated;
      toast.success(t('tags.messages.updated'));
      return updated;
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('tags.messages.updateError')));
      return null;
    } finally {
      updateLoading.value = false;
    }
  }

  return {
    currentOrganizationId,
    tags,
    tagsLoading,
    updateLoading,
    fetchTags,
    handleUpdateTags,
  };
}
