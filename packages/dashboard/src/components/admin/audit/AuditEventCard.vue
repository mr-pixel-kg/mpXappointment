<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import { Check, X, ExternalLink } from 'lucide-vue-next';
import type { AuditLogDetailResponseDto } from '@/types';
import { AuditStatus } from '@/types';
import { buildReturnState } from '@/composables/useReturnNavigation';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

defineProps<{
  log: AuditLogDetailResponseDto;
}>();

const { t } = useI18n();
const currentRoute = useRoute();
const router = useRouter();

const resourceRouteMap: Record<string, { name: string; paramKey: string }> = {
  organization: { name: 'admin-organization-detail', paramKey: 'organizationId' },
  user: { name: 'admin-user-detail', paramKey: 'userId' },
  audit_log: { name: 'admin-audit-detail', paramKey: 'auditLogId' },
  booking_instance: { name: 'admin-booking-registry-detail', paramKey: 'instanceId' },
  calendar: { name: 'admin-calendars', paramKey: '' },
  form: { name: 'admin-forms', paramKey: '' },
};

function canNavigateToResource(resourceType: string): boolean {
  return resourceType in resourceRouteMap;
}

function navigateToResource(resourceType: string, resourceId: string) {
  const route = resourceRouteMap[resourceType];
  if (!route) return;
  const state = buildReturnState(currentRoute);
  if (route.paramKey) {
    router.push({ name: route.name, params: { [route.paramKey]: resourceId }, state });
  } else {
    router.push({ name: route.name, state });
  }
}

function formatTimestamp(date: string): string {
  return new Date(date).toLocaleString();
}
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ t('admin.audit.event.title') }}</CardTitle>
      <CardDescription>{{ t('admin.audit.event.description') }}</CardDescription>
    </CardHeader>
    <CardContent class="space-y-4">
      <div class="grid gap-3">
        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{ t('admin.audit.event.eventType') }}</span>
          <span class="font-mono text-sm font-medium">{{ log.eventType }}</span>
        </div>

        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{ t('admin.labels.status') }}</span>
          <Badge
            :variant="log.status === AuditStatus.SUCCESS ? 'secondary' : 'destructive'"
            :class="
              log.status === AuditStatus.SUCCESS
                ? 'border-green-500/50 bg-green-500/10 text-green-600'
                : ''
            "
          >
            <Check
              v-if="log.status === AuditStatus.SUCCESS"
              class="mr-1 h-3 w-3"
            />
            <X
              v-else
              class="mr-1 h-3 w-3"
            />
            {{ log.status }}
          </Badge>
        </div>

        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{ t('admin.labels.timestamp') }}</span>
          <span class="text-sm font-medium">{{ formatTimestamp(log.createdAt) }}</span>
        </div>

        <div class="flex items-start justify-between gap-4">
          <span class="text-muted-foreground shrink-0 text-sm">{{
            t('admin.audit.event.logId')
          }}</span>
          <span class="text-right font-mono text-sm font-medium break-all">{{ log.id }}</span>
        </div>
      </div>

      <Separator />

      <div class="grid gap-3">
        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{
            t('admin.audit.event.resourceType')
          }}</span>
          <span class="text-sm font-medium">{{ log.resourceType }}</span>
        </div>

        <div class="flex items-start justify-between gap-4">
          <span class="text-muted-foreground shrink-0 text-sm">{{
            t('admin.audit.event.resourceId')
          }}</span>
          <Button
            v-if="!log.resourceName && canNavigateToResource(log.resourceType)"
            variant="link"
            class="h-auto p-0 font-mono text-sm"
            @click="navigateToResource(log.resourceType, log.resourceId)"
          >
            {{ log.resourceId }}
            <ExternalLink class="ml-1 h-3 w-3" />
          </Button>
          <span
            v-else
            class="text-right font-mono text-sm font-medium break-all"
          >{{
            log.resourceId
          }}</span>
        </div>

        <div
          v-if="log.resourceName"
          class="flex items-center justify-between"
        >
          <span class="text-muted-foreground text-sm">{{
            t('admin.audit.event.resourceName')
          }}</span>
          <Button
            v-if="canNavigateToResource(log.resourceType)"
            variant="link"
            class="h-auto p-0"
            @click="navigateToResource(log.resourceType, log.resourceId)"
          >
            {{ log.resourceName }}
            <ExternalLink class="ml-1 h-3 w-3" />
          </Button>
          <span
            v-else
            class="text-sm font-medium"
          >{{ log.resourceName }}</span>
        </div>
      </div>
    </CardContent>
  </Card>
</template>
