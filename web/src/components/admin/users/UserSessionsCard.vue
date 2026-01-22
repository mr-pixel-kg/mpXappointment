<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Monitor, Smartphone, Tablet } from 'lucide-vue-next';
import type { AdminUserDetailResponseDto } from '@/types';
import { formatRelativeTime } from '@/utils/formatRelativeTime';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

defineProps<{
  sessions: AdminUserDetailResponseDto['sessions'];
}>();

const { t } = useI18n();

const deviceIcons: Record<string, typeof Monitor> = {
  Desktop: Monitor,
  Mobile: Smartphone,
  Tablet: Tablet,
  Unknown: Monitor,
};
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ t('admin.users.sessions.title') }}</CardTitle>
      <CardDescription>{{ t('admin.users.sessions.description') }}</CardDescription>
    </CardHeader>
    <CardContent>
      <div v-if="sessions.length === 0" class="text-muted-foreground py-8 text-center text-sm">
        {{ t('admin.users.sessions.noSessions') }}
      </div>
      <div v-else class="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{{ t('admin.users.sessions.device') }}</TableHead>
              <TableHead>{{ t('admin.users.sessions.ipAddress') }}</TableHead>
              <TableHead>{{ t('admin.users.sessions.created') }}</TableHead>
              <TableHead>{{ t('admin.users.sessions.expires') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow v-for="session in sessions" :key="session.id">
              <TableCell>
                <div class="flex items-center gap-3">
                  <component
                    :is="deviceIcons[session.device ?? 'Unknown'] ?? deviceIcons.Unknown"
                    class="text-muted-foreground h-5 w-5"
                  />
                  <div>
                    <div class="font-medium">
                      {{ session.browser ?? 'Unknown' }}
                    </div>
                    <span class="text-muted-foreground text-sm">
                      {{ session.os ?? 'Unknown' }}
                    </span>
                  </div>
                </div>
              </TableCell>
              <TableCell class="font-mono text-sm">
                {{ session.ipAddress ?? 'Unknown' }}
              </TableCell>
              <TableCell class="text-muted-foreground">
                {{ formatRelativeTime(session.createdAt) }}
              </TableCell>
              <TableCell class="text-muted-foreground">
                {{ formatRelativeTime(session.expiresAt) }}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </CardContent>
  </Card>
</template>
