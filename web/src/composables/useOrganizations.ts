import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { organizationsApi } from '@/api/organizations.api';
import { getApiErrorMessage } from '@/utils/error';
import type { CreateOrganizationDto, OrganizationResponseDto } from '@/types';

export function useOrganizations() {
  const { t } = useI18n();

  const createLoading = ref(false);

  async function handleCreateOrganization(
    data: CreateOrganizationDto,
  ): Promise<OrganizationResponseDto | null> {
    createLoading.value = true;
    try {
      const organization = await organizationsApi.create(data);
      toast.success(t('organizations.messages.createSuccess'));
      return organization;
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('organizations.messages.createError')));
      return null;
    } finally {
      createLoading.value = false;
    }
  }

  return {
    createLoading,
    handleCreateOrganization,
  };
}
