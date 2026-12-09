import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { calendarsApi } from '@/api/calendars.api';
import router from '@/router';
import { useOrganizationStore } from './organization.store';
import type { CalendarResponseDto } from '@/types';

export const useCalendarStore = defineStore('calendar', () => {
  const organizationStore = useOrganizationStore();

  const currentCalendar = ref<CalendarResponseDto | null>(null);
  const isLoading = ref(false);

  const currentCalendarId = computed(() => currentCalendar.value?.id ?? null);
  const currentCalendarSlug = computed(() => currentCalendar.value?.slug ?? null);
  const membershipRole = computed(() => currentCalendar.value?.role ?? null);
  const currentUserRole = computed(() => currentCalendar.value?.accessRole ?? null);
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
      currentCalendar.value = await calendarsApi.findBySlug(organizationId, slug);
      return true;
    } catch {
      currentCalendar.value = null;
      return false;
    } finally {
      isLoading.value = false;
    }
  }

  async function setCurrentById(id: string): Promise<boolean> {
    if (currentCalendar.value?.id === id) return true;

    const organizationId = organizationStore.currentOrganizationId;
    if (!organizationId) return false;

    isLoading.value = true;
    try {
      currentCalendar.value = await calendarsApi.findOne(organizationId, id);
      return true;
    } catch {
      currentCalendar.value = null;
      return false;
    } finally {
      isLoading.value = false;
    }
  }

  function updateCurrentCalendar(data: Partial<CalendarResponseDto>): void {
    if (currentCalendar.value) {
      const oldSlug = currentCalendar.value.slug;
      currentCalendar.value = { ...currentCalendar.value, ...data };

      if (data.slug && data.slug !== oldSlug) {
        const currentRoute = router.currentRoute.value;
        if (currentRoute.params.calendarSlug) {
          void router.replace({
            name: currentRoute.name ?? undefined,
            params: {
              ...currentRoute.params,
              calendarSlug: data.slug,
            },
          });
        }
      }
    }
  }

  function clearCurrent(): void {
    currentCalendar.value = null;
  }

  function reset(): void {
    currentCalendar.value = null;
  }

  return {
    currentCalendar,
    isLoading,

    currentCalendarId,
    currentCalendarSlug,
    membershipRole,
    currentUserRole,
    isMember,
    isOwner,
    isEditor,
    canLeave,

    setCurrentBySlug,
    setCurrentById,
    updateCurrentCalendar,
    clearCurrent,
    reset,
  };
});
