import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { toast } from 'vue-sonner';
import { useAuthStore } from '@/stores/auth.store';
import { usersApi } from '@/api/users.api';
import { sessionsApi } from '@/api/sessions.api';
import type { Session, UpdateUserDto, ChangePasswordDto } from '@/types';

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === 'object' && error !== null && 'message' in error) {
    return String((error as { message: unknown }).message);
  }
  return fallback;
}

export function useSettings() {
  const router = useRouter();
  const authStore = useAuthStore();

  const sessions = ref<Session[]>([]);
  const sessionsLoading = ref(false);

  const profileLoading = ref(false);
  const passwordLoading = ref(false);
  const deleteLoading = ref(false);
  const avatarLoading = ref(false);

  const user = computed(() => authStore.user);

  const userInitials = computed(() => {
    return authStore.user?.username?.[0]?.toUpperCase() ?? 'U';
  });

  const profileCurrentValues = computed(() => ({
    email: authStore.user?.email ?? '',
    username: authStore.user?.username ?? '',
    firstName: authStore.user?.firstName ?? '',
    lastName: authStore.user?.lastName ?? '',
  }));

  async function fetchSessions() {
    sessionsLoading.value = true;
    try {
      const response = await sessionsApi.getSessions();
      sessions.value = response.items;
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to load sessions'));
    } finally {
      sessionsLoading.value = false;
    }
  }

  async function refreshUser() {
    try {
      const updatedUser = await usersApi.getMe();
      authStore.user = updatedUser;
    } catch (error) {
      console.error('Failed to refresh user:', error);
    }
  }

  async function handleProfileUpdate(data: UpdateUserDto) {
    profileLoading.value = true;
    try {
      await usersApi.updateMe(data);
      await refreshUser();
      toast.success('Profile updated successfully');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to update profile'));
    } finally {
      profileLoading.value = false;
    }
  }

  async function handlePasswordChange(data: ChangePasswordDto) {
    passwordLoading.value = true;
    try {
      await usersApi.changePassword(data);
      toast.success('Password changed successfully');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to change password'));
    } finally {
      passwordLoading.value = false;
    }
  }

  async function handleAccountDelete(password: string) {
    deleteLoading.value = true;
    try {
      await usersApi.deleteMe(password);
      toast.success('Account deleted successfully');
      authStore.clearAuthState();
      await router.push('/auth/login');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to delete account'));
      deleteLoading.value = false;
    }
  }

  async function handleTerminateSession(sessionId: string) {
    sessionsLoading.value = true;
    try {
      await sessionsApi.revokeSession(sessionId);
      await fetchSessions();
      toast.success('Session terminated successfully');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to terminate session'));
    } finally {
      sessionsLoading.value = false;
    }
  }

  async function handleTerminateAllOtherSessions() {
    sessionsLoading.value = true;
    try {
      await sessionsApi.revokeAllOtherSessions();
      await fetchSessions();
      toast.success('All other sessions terminated');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to terminate sessions'));
    } finally {
      sessionsLoading.value = false;
    }
  }

  async function handleAvatarUpload(file: File) {
    avatarLoading.value = true;
    try {
      await usersApi.uploadAvatar(file);
      await refreshUser();
      toast.success('Avatar updated successfully');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to upload avatar'));
    } finally {
      avatarLoading.value = false;
    }
  }

  async function handleAvatarDelete() {
    avatarLoading.value = true;
    try {
      await usersApi.deleteAvatar();
      await refreshUser();
      toast.success('Avatar removed successfully');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to remove avatar'));
    } finally {
      avatarLoading.value = false;
    }
  }

  return {
    user,
    sessions,

    profileLoading,
    passwordLoading,
    deleteLoading,
    sessionsLoading,
    avatarLoading,

    userInitials,
    profileCurrentValues,

    refreshUser,
    fetchSessions,
    handleProfileUpdate,
    handlePasswordChange,
    handleAccountDelete,
    handleTerminateSession,
    handleTerminateAllOtherSessions,
    handleAvatarUpload,
    handleAvatarDelete,
  };
}
