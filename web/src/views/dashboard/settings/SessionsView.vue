<script setup lang="ts">
import { onMounted } from 'vue';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SessionsManager } from '@/components/settings';
import { useSettings } from '@/composables/useSettings';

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
      <CardTitle>Active Sessions</CardTitle>
      <CardDescription>
        Manage your active sessions across all devices. You can terminate sessions you don't
        recognize.
      </CardDescription>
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
