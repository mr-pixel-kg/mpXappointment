<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Check, X } from 'lucide-vue-next';
import type { AuditLogDetailResponseDto } from '@/types';
import { AuditStatus } from '@/types';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

defineProps<{
  log: AuditLogDetailResponseDto;
}>();

const { t } = useI18n();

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
            <Check v-if="log.status === AuditStatus.SUCCESS" class="mr-1 h-3 w-3" />
            <X v-else class="mr-1 h-3 w-3" />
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
          <span class="text-right font-mono text-sm font-medium break-all">{{
            log.resourceId
          }}</span>
        </div>

        <div v-if="log.resourceName" class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{
            t('admin.audit.event.resourceName')
          }}</span>
          <span class="text-sm font-medium">{{ log.resourceName }}</span>
        </div>
      </div>
    </CardContent>
  </Card>
</template>
