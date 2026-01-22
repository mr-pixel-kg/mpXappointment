import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { organizationsApi } from '@/api/organizations.api';
import { invitationApi } from '@/api/invitations.api';
import { getApiErrorMessage } from '@/utils/error';
import type {
  CreateOrganizationDto,
  OrganizationResponseDto,
  AcceptByCodeDto,
  MemberResponseDto,
} from '@/types';

export function useOrganizations() {
  const { t } = useI18n();

  const createLoading = ref(false);
  const joinLoading = ref(false);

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

  async function handleJoinOrganization(data: AcceptByCodeDto): Promise<MemberResponseDto | null> {
    joinLoading.value = true;
    try {
      const membership = await invitationApi.acceptByCode(data);
      toast.success(t('organizations.messages.joinSuccess'));
      return membership;
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('organizations.messages.joinError')));
      return null;
    } finally {
      joinLoading.value = false;
    }
  }

  return {
    createLoading,
    joinLoading,
    handleCreateOrganization,
    handleJoinOrganization,
  };
}
