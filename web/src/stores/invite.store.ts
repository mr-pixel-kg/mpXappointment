import { defineStore } from "pinia";
import { ref, computed } from "vue";

export interface InviteInfo {
  identifier: string;
  organizationId?: string;
}

export const useInviteStore = defineStore(
  "invite",
  () => {
    const pendingInvite = ref<InviteInfo | null>(null);
    const showInviteModal = ref(false);

    const hasPendingInvite = computed(() => !!pendingInvite.value);

    function setInvite(identifier: string, organizationId?: string) {
      pendingInvite.value = { identifier, organizationId };
      showInviteModal.value = true;
    }

    function clearInvite() {
      pendingInvite.value = null;
      showInviteModal.value = false;
    }

    function closeInviteModal() {
      showInviteModal.value = false;
    }
    return {
      pendingInvite,
      showInviteModal,
      hasPendingInvite,
      setInvite,
      clearInvite,
      closeInviteModal,
    };
  },
  {
    persist: { pick: ["pendingInvite", "showInviteModal"] },
  },
);
