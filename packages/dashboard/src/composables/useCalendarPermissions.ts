import { computed } from 'vue';
import { storeToRefs } from 'pinia';
import { useCalendarStore } from '@/stores/calendar.store';

export function useCalendarPermissions() {
  const calendarStore = useCalendarStore();
  const { currentUserRole, isMember, isOwner, isEditor } = storeToRefs(calendarStore);

  const canEditCalendar = computed(() => isEditor.value);

  const canChangeVisibility = computed(() => isOwner.value);

  const canManageMembers = computed(() => isEditor.value);

  const canManageForms = computed(() => isEditor.value);

  const canManagePlugins = computed(() => isEditor.value);

  const canDeleteCalendar = computed(() => isOwner.value);

  const canLeaveCalendar = computed(() => isMember.value && !isOwner.value);

  return {
    currentUserRole,
    isMember,
    isOwner,
    isEditor,
    canEditCalendar,
    canChangeVisibility,
    canManageMembers,
    canManageForms,
    canManagePlugins,
    canDeleteCalendar,
    canLeaveCalendar,
  };
}
