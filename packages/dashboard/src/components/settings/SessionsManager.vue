<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { Monitor, Smartphone, Tablet } from 'lucide-vue-next';
import type { Session, PaginationMeta } from '@/types';
import { formatRelativeTime } from '@/utils/formatRelativeTime';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import ListPagination from '@/components/ListPagination.vue';
import { ConfirmActionDialog } from '@/components/danger-zone';

const { t } = useI18n();

const props = defineProps<{
  sessions: Session[];
  meta: PaginationMeta | null;
  isLoading?: boolean;
}>();

const emit = defineEmits<{
  terminateSession: [sessionId: string];
  pageChange: [page: number];
  pageSizeChange: [size: number];
}>();

const sessionToTerminate = ref<Session | null>(null);
const showTerminateDialog = ref(false);

const deviceIcons: Record<string, typeof Monitor> = {
  Desktop: Monitor,
  Mobile: Smartphone,
  Tablet: Tablet,
  Unknown: Monitor,
};

function describe(name?: string | null, version?: string | null) {
  if (!name) return t('settings.sessions.unknown');
  return version ? `${name} ${version}` : name;
}

function handleTerminateClick(session: Session) {
  sessionToTerminate.value = session;
  showTerminateDialog.value = true;
}

function confirmTerminate() {
  if (sessionToTerminate.value) {
    emit('terminateSession', sessionToTerminate.value.id);
  }
  showTerminateDialog.value = false;
  sessionToTerminate.value = null;
}
</script>

<template>
  <div class="space-y-4">
    <div
      v-if="props.isLoading && !props.sessions.length"
      class="space-y-3"
    >
      <Skeleton class="h-12 w-full" />
      <Skeleton class="h-12 w-full" />
    </div>

    <div
      v-else
      class="rounded-md border"
    >
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{{ t('settings.sessions.device') }}</TableHead>
            <TableHead class="hidden sm:table-cell">
              {{ t('settings.sessions.ipAddress') }}
            </TableHead>
            <TableHead>{{ t('settings.sessions.lastActive') }}</TableHead>
            <TableHead class="w-0" />
          </TableRow>
        </TableHeader>
        <TableBody>
          <template v-if="props.sessions.length">
            <TableRow
              v-for="session in props.sessions"
              :key="session.id"
            >
              <TableCell>
                <div class="flex items-center gap-3">
                  <component
                    :is="deviceIcons[session.deviceType] ?? Monitor"
                    class="text-muted-foreground size-4 shrink-0"
                  />
                  <div class="min-w-0">
                    <div class="flex items-center gap-2">
                      <span class="font-medium">
                        {{ describe(session.browser, session.browserVersion) }}
                      </span>
                      <Badge
                        v-if="session.isCurrent"
                        variant="outline"
                      >
                        {{ t('settings.sessions.current') }}
                      </Badge>
                    </div>
                    <span class="text-muted-foreground text-sm">
                      {{ describe(session.os, session.osVersion) }}
                    </span>
                  </div>
                </div>
              </TableCell>
              <TableCell class="text-muted-foreground hidden font-mono text-sm sm:table-cell">
                {{ session.ipAddress ?? t('settings.sessions.unknown') }}
              </TableCell>
              <TableCell class="text-muted-foreground">
                {{ formatRelativeTime(session.updatedAt) }}
              </TableCell>
              <TableCell class="text-right">
                <Button
                  v-if="!session.isCurrent"
                  variant="ghost"
                  size="sm"
                  :disabled="props.isLoading"
                  @click="handleTerminateClick(session)"
                >
                  {{ t('settings.sessions.signOut') }}
                </Button>
              </TableCell>
            </TableRow>
          </template>
          <TableRow v-else>
            <TableCell
              :colspan="4"
              class="text-muted-foreground h-24 text-center"
            >
              {{ t('settings.sessions.empty') }}
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>

    <ListPagination
      :meta="props.meta"
      :page-sizes="[10, 20, 50]"
      :is-loading="props.isLoading"
      @page-change="(page) => emit('pageChange', page)"
      @page-size-change="(size) => emit('pageSizeChange', size)"
    />

    <ConfirmActionDialog
      v-model:open="showTerminateDialog"
      :title="
        t('settings.sessions.terminateConfirmTitle', {
          browser: describe(sessionToTerminate?.browser),
          os: describe(sessionToTerminate?.os),
        })
      "
      :description="t('settings.sessions.terminateConfirmDescription')"
      :action-label="t('settings.sessions.signOut')"
      @confirm="confirmTerminate"
    />
  </div>
</template>
