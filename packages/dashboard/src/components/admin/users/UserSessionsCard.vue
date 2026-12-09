<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { Monitor, Smartphone, Tablet, MoreHorizontal, LogOut } from 'lucide-vue-next';
import type { AdminUserDetailResponseDto, UserSessionDto } from '@/types';
import { sessionsApi } from '@/api/sessions.api';
import { getApiErrorMessage } from '@/utils/error';
import { formatRelativeTime } from '@/utils/formatRelativeTime';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

defineProps<{
  sessions: AdminUserDetailResponseDto['sessions'];
}>();

const emit = defineEmits<{
  sessionRevoked: [];
}>();

const { t } = useI18n();

const selectedSession = ref<UserSessionDto | null>(null);
const showRevokeDialog = ref(false);
const isRevoking = ref(false);

const deviceIcons: Record<string, typeof Monitor> = {
  Desktop: Monitor,
  Mobile: Smartphone,
  Tablet: Tablet,
  Unknown: Monitor,
};

function impersonatorName(session: UserSessionDto): string {
  const impersonator = session.impersonatedBy;
  if (!impersonator) return '';
  return (
    [impersonator.firstName, impersonator.lastName].filter(Boolean).join(' ') ||
    impersonator.username
  );
}

function openRevokeDialog(session: UserSessionDto) {
  selectedSession.value = session;
  showRevokeDialog.value = true;
}

async function handleRevokeSession() {
  if (!selectedSession.value) return;

  isRevoking.value = true;
  try {
    await sessionsApi.revokeSession(selectedSession.value.id);
    toast.success(t('admin.users.sessions.sessionRevoked'));
    showRevokeDialog.value = false;
    emit('sessionRevoked');
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('admin.users.sessions.sessionRevokeError')));
  } finally {
    isRevoking.value = false;
  }
}
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ t('admin.users.sessions.title') }}</CardTitle>
      <CardDescription>{{ t('admin.users.sessions.description') }}</CardDescription>
    </CardHeader>
    <CardContent>
      <div
        v-if="sessions.length === 0"
        class="text-muted-foreground py-8 text-center text-sm"
      >
        {{ t('admin.users.sessions.noSessions') }}
      </div>
      <div
        v-else
        class="rounded-md border"
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{{ t('admin.users.sessions.device') }}</TableHead>
              <TableHead>{{ t('admin.users.sessions.ipAddress') }}</TableHead>
              <TableHead>{{ t('admin.users.sessions.created') }}</TableHead>
              <TableHead>{{ t('admin.users.sessions.expires') }}</TableHead>
              <TableHead class="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow
              v-for="session in sessions"
              :key="session.id"
            >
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
                    <Badge
                      v-if="session.impersonatedBy"
                      variant="outline"
                      class="mt-1 block w-fit border-amber-500/50 bg-amber-500/10 text-amber-600"
                    >
                      {{ t('admin.users.sessions.impersonatedBy', { name: impersonatorName(session) }) }}
                    </Badge>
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
              <TableCell class="text-right">
                <div @click.stop>
                  <DropdownMenu>
                    <DropdownMenuTrigger as-child>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                      >
                        <MoreHorizontal class="h-4 w-4" />
                        <span class="sr-only">{{ t('common.actions.openMenu') }}</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        class="text-destructive"
                        @click="openRevokeDialog(session)"
                      >
                        <LogOut class="mr-2 h-4 w-4" />
                        {{ t('admin.users.sessions.revokeSession') }}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </CardContent>

    <AlertDialog v-model:open="showRevokeDialog">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{{ t('admin.users.sessions.revokeConfirmTitle') }}</AlertDialogTitle>
          <AlertDialogDescription>
            {{ t('admin.users.sessions.revokeConfirmDescription') }}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel
            :disabled="isRevoking"
            @click="showRevokeDialog = false"
          >
            {{ t('common.actions.cancel') }}
          </AlertDialogCancel>
          <AlertDialogAction
            :disabled="isRevoking"
            class="bg-destructive hover:bg-destructive/90 text-white"
            @click="handleRevokeSession"
          >
            <LogOut class="mr-2 h-4 w-4" />
            {{ t('admin.users.sessions.revokeSession') }}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </Card>
</template>
