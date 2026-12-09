import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { formsApi } from '@/api/forms.api';
import router from '@/router';
import { useOrganizationStore } from './organization.store';
import type { FormResponseDto } from '@/types';

export const useFormStore = defineStore('form', () => {
  const organizationStore = useOrganizationStore();

  const currentForm = ref<FormResponseDto | null>(null);
  const isLoading = ref(false);

  const currentFormId = computed(() => currentForm.value?.id ?? null);
  const currentFormSlug = computed(() => currentForm.value?.slug ?? null);
  const membershipRole = computed(() => currentForm.value?.role ?? null);
  const currentUserRole = computed(() => currentForm.value?.accessRole ?? null);
  const isMember = computed(() => membershipRole.value !== null);
  const isOwner = computed(() => currentUserRole.value === 'owner');
  const isEditor = computed(
    () => currentUserRole.value === 'owner' || currentUserRole.value === 'editor',
  );
  const canLeave = computed(() => isMember.value && membershipRole.value !== 'owner');

  async function setCurrentBySlug(slug: string): Promise<boolean> {
    const organizationId = organizationStore.currentOrganizationId;
    if (!organizationId) return false;

    isLoading.value = true;
    try {
      currentForm.value = await formsApi.findBySlug(organizationId, slug);
      return true;
    } catch {
      currentForm.value = null;
      return false;
    } finally {
      isLoading.value = false;
    }
  }

  async function setCurrentById(id: string): Promise<boolean> {
    if (currentForm.value?.id === id) return true;

    const organizationId = organizationStore.currentOrganizationId;
    if (!organizationId) return false;

    isLoading.value = true;
    try {
      currentForm.value = await formsApi.findOne(organizationId, id);
      return true;
    } catch {
      currentForm.value = null;
      return false;
    } finally {
      isLoading.value = false;
    }
  }

  function updateCurrentForm(data: Partial<FormResponseDto>): void {
    if (currentForm.value) {
      const oldSlug = currentForm.value.slug;
      currentForm.value = { ...currentForm.value, ...data };

      if (data.slug && data.slug !== oldSlug) {
        const currentRoute = router.currentRoute.value;
        if (currentRoute.params.formSlug) {
          void router.replace({
            name: currentRoute.name ?? undefined,
            params: {
              ...currentRoute.params,
              formSlug: data.slug,
            },
          });
        }
      }
    }
  }

  function clearCurrent(): void {
    currentForm.value = null;
  }

  function reset(): void {
    currentForm.value = null;
  }

  return {
    currentForm,
    isLoading,

    currentFormId,
    currentFormSlug,
    membershipRole,
    currentUserRole,
    isMember,
    isOwner,
    isEditor,
    canLeave,

    setCurrentBySlug,
    setCurrentById,
    updateCurrentForm,
    clearCurrent,
    reset,
  };
});
