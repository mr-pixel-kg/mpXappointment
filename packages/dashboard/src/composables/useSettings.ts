import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { useDebounceFn } from '@vueuse/core';
import { useAuthStore } from '@/stores/auth.store';
import { usersApi } from '@/api/users.api';
import { sessionsApi } from '@/api/sessions.api';
import { getApiErrorMessage } from '@/utils/error';
import { setLocale, type SupportedLocale } from '@/i18n';
import { useTheme } from '@/composables/useTheme';
import { useUiPreferencesStore } from '@/stores/ui-preferences.store';
import type {
  ChangePasswordDto,
  PaginationMeta,
  Session,
  SessionQueryDto,
  Theme,
  UpdateUserDto,
} from '@/types';

export function useSettings() {
  const router = useRouter();
  const authStore = useAuthStore();
  const { applyTheme } = useTheme();
  const uiStore = useUiPreferencesStore();

  const sessions = ref<Session[]>([]);
  const sessionsMeta = ref<PaginationMeta | null>(null);
  const sessionsQuery = ref<SessionQueryDto>({
    page: 1,
    limit: uiStore.get<number>('pageSize:sessions', 5),
    search: uiStore.get<string>('search:sessions', ''),
  });
  const sessionsSearchInput = ref(uiStore.get<string>('search:sessions', ''));
  const sessionsLoading = ref(false);

  const profileLoading = ref(false);
  const passwordLoading = ref(false);
  const deleteLoading = ref(false);
  const avatarLoading = ref(false);
  const languageLoading = ref(false);
  const themeLoading = ref(false);

  const { t } = useI18n();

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

  const debouncedSessionsSearch = useDebounceFn((value: string) => {
    sessionsQuery.value = {
      ...sessionsQuery.value,
      search: value,
      page: 1,
    };
    void fetchSessions();
  }, 300);

  watch(sessionsSearchInput, (value) => {
    uiStore.set('search:sessions', value);
    debouncedSessionsSearch(value);
  });

  function setSessionsPage(page: number) {
    sessionsQuery.value = { ...sessionsQuery.value, page };
    void fetchSessions();
  }

  function setSessionsPageSize(limit: number) {
    uiStore.set('pageSize:sessions', limit);
    sessionsQuery.value = { ...sessionsQuery.value, limit, page: 1 };
    void fetchSessions();
  }

  async function fetchSessions() {
    sessionsLoading.value = true;
    try {
      const response = await sessionsApi.getSessions(sessionsQuery.value);
      sessions.value = response.items;
      sessionsMeta.value = response.meta;
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('settings.messages.sessionsLoadError')));
    } finally {
      sessionsLoading.value = false;
    }
  }

  async function refreshUser() {
    try {
      authStore.user = await usersApi.getMe();
    } catch (error) {
      console.error('Failed to refresh user:', error);
    }
  }

  async function handleProfileUpdate(data: UpdateUserDto) {
    profileLoading.value = true;
    try {
      await usersApi.updateMe(data);
      await refreshUser();
      toast.success(t('settings.messages.profileUpdated'));
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('settings.messages.profileUpdateError')));
    } finally {
      profileLoading.value = false;
    }
  }

  async function handlePasswordChange(data: ChangePasswordDto) {
    passwordLoading.value = true;
    try {
      await usersApi.changePassword(data);
      toast.success(t('settings.messages.passwordChanged'));
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('settings.messages.passwordChangeError')));
    } finally {
      passwordLoading.value = false;
    }
  }

  async function handleAccountDelete(password: string) {
    deleteLoading.value = true;
    try {
      await usersApi.deleteMe(password);
      toast.success(t('settings.messages.accountDeleted'));
      authStore.clearAuthState();
      await router.push('/auth/login');
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('settings.messages.accountDeleteError')));
      deleteLoading.value = false;
    }
  }

  async function handleTerminateSession(sessionId: string) {
    sessionsLoading.value = true;
    try {
      await sessionsApi.revokeSession(sessionId);
      await fetchSessions();
      toast.success(t('settings.messages.sessionTerminated'));
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('settings.messages.sessionTerminateError')));
    } finally {
      sessionsLoading.value = false;
    }
  }

  async function handleTerminateAllOtherSessions() {
    sessionsLoading.value = true;
    try {
      await sessionsApi.revokeAllOtherSessions();
      await fetchSessions();
      toast.success(t('settings.messages.allSessionsTerminated'));
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('settings.messages.allSessionsTerminateError')));
    } finally {
      sessionsLoading.value = false;
    }
  }

  async function handleAvatarUpload(file: File) {
    avatarLoading.value = true;
    try {
      await usersApi.uploadAvatar(file);
      await refreshUser();
      toast.success(t('settings.messages.avatarUpdated'));
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('settings.messages.avatarUpdateError')));
    } finally {
      avatarLoading.value = false;
    }
  }

  async function handleAvatarDelete() {
    avatarLoading.value = true;
    try {
      await usersApi.deleteAvatar();
      await refreshUser();
      toast.success(t('settings.messages.avatarRemoved'));
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('settings.messages.avatarRemoveError')));
    } finally {
      avatarLoading.value = false;
    }
  }

  async function handleLanguageChange(language: SupportedLocale) {
    languageLoading.value = true;
    try {
      await usersApi.updateMe({ language });
      setLocale(language);
      await refreshUser();
      toast.success(t('settings.language.success'));
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('settings.language.updateError')));
    } finally {
      languageLoading.value = false;
    }
  }

  async function handleThemeChange(theme: Theme) {
    themeLoading.value = true;
    try {
      await usersApi.updateMe({ theme });
      applyTheme(theme);
      await refreshUser();
      toast.success(t('settings.appearance.theme.success'));
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('settings.appearance.theme.error')));
    } finally {
      themeLoading.value = false;
    }
  }

  return {
    user,
    sessions,
    sessionsMeta,
    sessionsQuery,
    sessionsSearchInput,

    profileLoading,
    passwordLoading,
    deleteLoading,
    sessionsLoading,
    avatarLoading,
    languageLoading,
    themeLoading,

    userInitials,
    profileCurrentValues,

    refreshUser,
    fetchSessions,
    setSessionsPage,
    setSessionsPageSize,
    handleProfileUpdate,
    handlePasswordChange,
    handleAccountDelete,
    handleTerminateSession,
    handleTerminateAllOtherSessions,
    handleAvatarUpload,
    handleAvatarDelete,
    handleLanguageChange,
    handleThemeChange,
  };
}
