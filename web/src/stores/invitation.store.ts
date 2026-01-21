import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { invitationApi } from '@/api/invitations.api';
import type { MemberResponseDto } from '@/types';

const TOKEN_EXPIRY_MS = 6 * 24 * 60 * 60 * 1000;

interface PendingInvitation {
  token: string;
  storedAt: number;
}

export const useInvitationStore = defineStore(
  'invitation',
  () => {
    const pendingInvitation = ref<PendingInvitation | null>(null);
    const isProcessing = ref(false);

    const hasPendingInvitation = computed(() => {
      if (!pendingInvitation.value) return false;
      const isExpired = Date.now() - pendingInvitation.value.storedAt > TOKEN_EXPIRY_MS;
      if (isExpired) {
        pendingInvitation.value = null;
        return false;
      }
      return true;
    });

    function storeInvitationToken(token: string): void {
      pendingInvitation.value = {
        token,
        storedAt: Date.now(),
      };
    }

    function clearInvitationToken(): void {
      pendingInvitation.value = null;
    }

    async function acceptPendingInvitation(): Promise<MemberResponseDto | null> {
      if (!hasPendingInvitation.value || !pendingInvitation.value) {
        return null;
      }

      isProcessing.value = true;
      try {
        const result = await invitationApi.accept(pendingInvitation.value.token);
        clearInvitationToken();
        return result;
      } catch (error) {
        clearInvitationToken();
        throw error;
      } finally {
        isProcessing.value = false;
      }
    }

    return {
      pendingInvitation,
      isProcessing,
      hasPendingInvitation,
      storeInvitationToken,
      clearInvitationToken,
      acceptPendingInvitation,
    };
  },
  {
    persist: {
      key: 'invitation',
      pick: ['pendingInvitation'],
    },
  },
);
