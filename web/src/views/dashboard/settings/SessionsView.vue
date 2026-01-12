<script setup lang="ts">
import { onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SessionsManager } from '@/components/settings';
import { useSettings } from '@/composables/useSettings';

const { t } = useI18n();
const {
  sessions,
  sessionsLoading,
  fetchSessions,
  handleTerminateSession,
  handleTerminateAllOtherSessions,
} = useSettings();

onMounted(() => {
  fetchSessions();
});
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ t('settings.sessions.title') }}</CardTitle>
      <CardDescription>{{ t('settings.sessions.description') }}</CardDescription>
    </CardHeader>
    <CardContent>
      <SessionsManager
        :sessions="sessions ?? []"
        :is-loading="sessionsLoading"
        @terminate-session="handleTerminateSession"
        @terminate-all-other-sessions="handleTerminateAllOtherSessions"
      />
    </CardContent>
  </Card>
</template>
