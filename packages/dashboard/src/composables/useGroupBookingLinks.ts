import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { storeToRefs } from 'pinia';
import { groupBookingLinksApi } from '@/api/group-booking-links.api';
import { useBookingInstances } from '@/composables/useBookingInstances';
import { useOrganizationStore } from '@/stores/organization.store';
import { buildGroupBookingUrl } from '@/utils/booking-url';
import { getApiErrorMessage } from '@/utils/error';
import type {
  CreateGroupBookingLinkDto,
  GroupBookingLinkResponseDto,
  UpdateGroupBookingLinkDto,
} from '@/types';

export function useGroupBookingLinks() {
  const { t } = useI18n();

  const organizationStore = useOrganizationStore();
  const { currentOrganizationId } = storeToRefs(organizationStore);
  const organizationIdRef = computed(() => currentOrganizationId.value ?? undefined);
  const { healthyInstances, fetchInstances } = useBookingInstances(organizationIdRef);
  const defaultInstance = computed(() => healthyInstances.value[0] ?? null);

  const links = ref<GroupBookingLinkResponseDto[]>([]);
  const isLoading = ref(false);
  const saveLoading = ref(false);
  const deleteLoading = ref(false);
  let latestRequest = 0;

  async function fetchLinks() {
    const organizationId = currentOrganizationId.value;
    if (!organizationId) return;

    const request = ++latestRequest;
    isLoading.value = true;
    try {
      const [items] = await Promise.all([
        groupBookingLinksApi.findAll(organizationId),
        healthyInstances.value.length ? Promise.resolve() : fetchInstances(),
      ]);
      if (request === latestRequest) links.value = items;
    } catch (error) {
      if (request === latestRequest) {
        toast.error(getApiErrorMessage(error, t('groupBookingLinks.messages.loadError')));
      }
    } finally {
      if (request === latestRequest) isLoading.value = false;
    }
  }

  watch(
    currentOrganizationId,
    (newOrgId, oldOrgId) => {
      if (newOrgId && newOrgId !== oldOrgId) {
        links.value = [];
        void fetchLinks();
      }
    },
    { immediate: true },
  );

  async function handleCreate(
    dto: CreateGroupBookingLinkDto,
  ): Promise<GroupBookingLinkResponseDto | null> {
    if (!currentOrganizationId.value) return null;

    saveLoading.value = true;
    try {
      const link = await groupBookingLinksApi.create(currentOrganizationId.value, dto);
      toast.success(t('groupBookingLinks.messages.created'));
      await fetchLinks();
      return link;
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('groupBookingLinks.messages.createError')));
      return null;
    } finally {
      saveLoading.value = false;
    }
  }

  async function handleUpdate(
    linkId: string,
    dto: UpdateGroupBookingLinkDto,
  ): Promise<GroupBookingLinkResponseDto | null> {
    if (!currentOrganizationId.value) return null;

    saveLoading.value = true;
    try {
      const link = await groupBookingLinksApi.update(currentOrganizationId.value, linkId, dto);
      toast.success(t('groupBookingLinks.messages.updated'));
      await fetchLinks();
      return link;
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('groupBookingLinks.messages.updateError')));
      return null;
    } finally {
      saveLoading.value = false;
    }
  }

  async function handleDelete(linkId: string): Promise<boolean> {
    if (!currentOrganizationId.value) return false;

    deleteLoading.value = true;
    try {
      await groupBookingLinksApi.remove(currentOrganizationId.value, linkId);
      toast.success(t('groupBookingLinks.messages.deleted'));
      await fetchLinks();
      return true;
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('groupBookingLinks.messages.deleteError')));
      return false;
    } finally {
      deleteLoading.value = false;
    }
  }

  function urlFor(link: Pick<GroupBookingLinkResponseDto, 'token'>): string | null {
    if (!defaultInstance.value) return null;
    return buildGroupBookingUrl(defaultInstance.value, link.token);
  }

  async function copyLink(link: Pick<GroupBookingLinkResponseDto, 'token'>) {
    const url = urlFor(link);
    if (!url) {
      toast.error(t('groupBookingLinks.messages.noInstances'));
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success(t('groupBookingLinks.messages.linkCopied'));
    } catch {
      toast.error(t('groupBookingLinks.messages.copyFailed'));
    }
  }

  return {
    currentOrganizationId,
    defaultInstance,
    links,
    isLoading,
    saveLoading,
    deleteLoading,
    fetchLinks,
    handleCreate,
    handleUpdate,
    handleDelete,
    urlFor,
    copyLink,
  };
}
