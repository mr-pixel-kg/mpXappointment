<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Check, X } from 'lucide-vue-next';
import type { AuditLogDetailResponseDto } from '@/types';
import { AuditStatus } from '@/types';
import { formatRelativeTime } from '@/utils/formatRelativeTime';
import { buildReturnState } from '@/composables/useReturnNavigation';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

defineProps<{
  relatedEvents: AuditLogDetailResponseDto['relatedEvents'];
}>();

const { t } = useI18n();
const route = useRoute();
const router = useRouter();

function navigateToAuditDetail(eventId: string) {
  router.push({
    name: 'admin-audit-detail',
    params: { auditLogId: eventId },
    state: buildReturnState(route),
  });
}
</script>

<template>
  <Card v-if="relatedEvents && relatedEvents.length > 0">
    <CardHeader>
      <CardTitle>{{ t('admin.audit.relatedEvents.title') }}</CardTitle>
      <CardDescription>{{ t('admin.audit.relatedEvents.description') }}</CardDescription>
    </CardHeader>
    <CardContent>
      <div class="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{{ t('admin.audit.event.eventType') }}</TableHead>
              <TableHead>{{ t('admin.labels.status') }}</TableHead>
              <TableHead>{{ t('admin.audit.relatedEvents.resource') }}</TableHead>
              <TableHead>{{ t('admin.labels.timestamp') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow
              v-for="relatedEvent in relatedEvents"
              :key="relatedEvent.id"
              class="cursor-pointer"
              @click="navigateToAuditDetail(relatedEvent.id)"
            >
              <TableCell class="font-mono text-sm font-medium">
                {{
                  relatedEvent.eventType
                }}
              </TableCell>
              <TableCell>
                <Badge
                  :variant="
                    relatedEvent.status === AuditStatus.SUCCESS ? 'secondary' : 'destructive'
                  "
                  :class="
                    relatedEvent.status === AuditStatus.SUCCESS
                      ? 'border-green-500/50 bg-green-500/10 text-green-600'
                      : ''
                  "
                >
                  <Check
                    v-if="relatedEvent.status === AuditStatus.SUCCESS"
                    class="mr-1 h-3 w-3"
                  />
                  <X
                    v-else
                    class="mr-1 h-3 w-3"
                  />
                  {{ relatedEvent.status }}
                </Badge>
              </TableCell>
              <TableCell>
                <div class="flex flex-col">
                  <span class="text-sm font-medium">{{
                    relatedEvent.resourceName ?? relatedEvent.resourceId
                  }}</span>
                  <span class="text-muted-foreground text-sm">{{ relatedEvent.resourceType }}</span>
                </div>
              </TableCell>
              <TableCell class="text-muted-foreground text-sm">
                {{ formatRelativeTime(relatedEvent.createdAt) }}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </CardContent>
  </Card>
</template>
