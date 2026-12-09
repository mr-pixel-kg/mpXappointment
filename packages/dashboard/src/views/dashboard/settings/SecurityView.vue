<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PasswordForm, SessionsManager, TwoFactorSettings } from '@/components/settings';
import { ConfirmActionDialog } from '@/components/danger-zone';
import { useSettings } from '@/composables/useSettings';

const { t } = useI18n();
const {
  passwordLoading,
  handlePasswordChange,
  sessions,
  sessionsMeta,
  sessionsLoading,
  fetchSessions,
  setSessionsPage,
  setSessionsPageSize,
  handleTerminateSession,
  handleTerminateAllOtherSessions,
} = useSettings();

const showTerminateAllDialog = ref(false);
const hasOtherSessions = computed(
  () => (sessionsMeta.value?.totalItems ?? 0) > 1 || sessions.value.some((s) => !s.isCurrent),
);

function confirmTerminateAll() {
  showTerminateAllDialog.value = false;
  void handleTerminateAllOtherSessions();
}

onMounted(() => {
  void fetchSessions();
});
</script>

<template>
  <div class="space-y-6">
    <Card>
      <CardHeader>
        <CardTitle>{{ t('settings.password.title') }}</CardTitle>
      </CardHeader>
      <CardContent>
        <PasswordForm
          :is-loading="passwordLoading"
          @submit="handlePasswordChange"
        />
      </CardContent>
    </Card>

    <Card>
      <CardHeader>
        <CardTitle>{{ t('settings.twoFactor.title') }}</CardTitle>
      </CardHeader>
      <CardContent>
        <TwoFactorSettings />
      </CardContent>
    </Card>

    <Card>
      <CardHeader>
        <CardTitle>{{ t('settings.sessions.title') }}</CardTitle>
        <CardAction v-if="hasOtherSessions">
          <Button
            variant="outline"
            size="sm"
            :disabled="sessionsLoading"
            @click="showTerminateAllDialog = true"
          >
            {{ t('settings.sessions.terminateAll') }}
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <SessionsManager
          :sessions="sessions"
          :meta="sessionsMeta"
          :is-loading="sessionsLoading"
          @page-change="setSessionsPage"
          @page-size-change="setSessionsPageSize"
          @terminate-session="handleTerminateSession"
        />
      </CardContent>
    </Card>

    <ConfirmActionDialog
      v-model:open="showTerminateAllDialog"
      :title="t('settings.sessions.terminateAllConfirmTitle')"
      :description="t('settings.sessions.terminateAllConfirmDescription')"
      :action-label="t('settings.sessions.terminateAllAction')"
      @confirm="confirmTerminateAll"
    />
  </div>
</template>
