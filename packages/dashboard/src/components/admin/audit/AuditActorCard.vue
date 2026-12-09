<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import { Globe, Monitor, FileText, Clock, Link, ExternalLink } from 'lucide-vue-next';
import type { AuditLogDetailResponseDto } from '@/types';
import { ActorType } from '@/types';
import { buildReturnState } from '@/composables/useReturnNavigation';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

defineProps<{
  log: AuditLogDetailResponseDto;
}>();

const { t } = useI18n();
const route = useRoute();
const router = useRouter();

function navigateToUser(actorId: string) {
  router.push({
    name: 'admin-user-detail',
    params: { userId: actorId },
    state: buildReturnState(route),
  });
}

function getActorDisplay(l: AuditLogDetailResponseDto): string {
  if (l.actor) {
    return l.actor.username;
  }
  if (l.actorType === ActorType.SYSTEM) {
    return t('admin.audit.actorSystem');
  }
  if (l.actorType === ActorType.SERVICE) {
    return t('admin.audit.actorService');
  }
  return l.actorId ?? t('admin.audit.actorUnknown');
}
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ t('admin.audit.actorInfo.title') }}</CardTitle>
      <CardDescription>{{ t('admin.audit.actorInfo.description') }}</CardDescription>
    </CardHeader>
    <CardContent class="space-y-4">
      <div class="grid gap-3">
        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{
            t('admin.audit.actorInfo.actorType')
          }}</span>
          <Badge variant="secondary">
            {{ log.actorType }}
          </Badge>
        </div>

        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{ t('admin.audit.actorInfo.actor') }}</span>
          <Button
            v-if="log.actorType === ActorType.USER && log.actorId"
            variant="link"
            class="h-auto p-0"
            @click="navigateToUser(log.actorId)"
          >
            {{ getActorDisplay(log) }}
            <ExternalLink class="ml-1 h-3 w-3" />
          </Button>
          <span
            v-else
            class="text-sm font-medium"
          >{{ getActorDisplay(log) }}</span>
        </div>

        <div
          v-if="log.actor?.email"
          class="flex items-center justify-between gap-4"
        >
          <span class="text-muted-foreground shrink-0 text-sm">{{ t('admin.labels.email') }}</span>
          <span class="text-right text-sm font-medium break-all">{{ log.actor.email }}</span>
        </div>

        <div
          v-if="log.impersonator"
          class="flex items-center justify-between"
        >
          <span class="text-muted-foreground text-sm">{{
            t('admin.audit.actorInfo.impersonator')
          }}</span>
          <Button
            variant="link"
            class="h-auto p-0 text-amber-600"
            @click="navigateToUser(log.impersonator.id)"
          >
            {{ log.impersonator.username }}
            <ExternalLink class="ml-1 h-3 w-3" />
          </Button>
        </div>

        <div
          v-if="log.actorId"
          class="flex items-start justify-between gap-4"
        >
          <span class="text-muted-foreground shrink-0 text-sm">{{
            t('admin.audit.actorInfo.actorId')
          }}</span>
          <span class="text-right font-mono text-sm font-medium break-all">{{ log.actorId }}</span>
        </div>
      </div>

      <Separator />

      <div class="space-y-3">
        <h4 class="text-sm font-medium">
          {{ t('admin.audit.requestDetails.title') }}
        </h4>

        <div
          v-if="log.ipAddress"
          class="flex items-center gap-2 text-sm"
        >
          <Globe class="text-muted-foreground h-4 w-4 shrink-0" />
          <span class="text-muted-foreground shrink-0">{{
            t('admin.audit.requestDetails.ipAddress')
          }}</span>
          <span class="font-mono font-medium">{{ log.ipAddress }}</span>
        </div>

        <div
          v-if="log.userAgent"
          class="flex items-start gap-2 text-sm"
        >
          <Monitor class="text-muted-foreground mt-0.5 h-4 w-4 shrink-0" />
          <span class="text-muted-foreground shrink-0">{{
            t('admin.audit.requestDetails.userAgent')
          }}</span>
          <span class="font-mono font-medium break-words">{{ log.userAgent }}</span>
        </div>

        <div
          v-if="log.requestId"
          class="flex items-start gap-2 text-sm"
        >
          <FileText class="text-muted-foreground mt-0.5 h-4 w-4 shrink-0" />
          <span class="text-muted-foreground shrink-0">{{
            t('admin.audit.requestDetails.requestId')
          }}</span>
          <span class="font-mono font-medium break-all">{{ log.requestId }}</span>
        </div>

        <div
          v-if="log.correlationId"
          class="flex items-start gap-2 text-sm"
        >
          <Link class="text-muted-foreground mt-0.5 h-4 w-4 shrink-0" />
          <span class="text-muted-foreground shrink-0">{{
            t('admin.audit.requestDetails.correlationId')
          }}</span>
          <span class="font-mono font-medium break-all">{{ log.correlationId }}</span>
        </div>

        <div
          v-if="log.durationMs != null"
          class="flex items-center gap-2 text-sm"
        >
          <Clock class="text-muted-foreground h-4 w-4 shrink-0" />
          <span class="text-muted-foreground shrink-0">{{
            t('admin.audit.requestDetails.duration')
          }}</span>
          <span class="font-mono font-medium">{{ log.durationMs }}{{ t('admin.audit.requestDetails.ms') }}</span>
        </div>

        <div
          v-if="
            !log.ipAddress &&
              !log.userAgent &&
              !log.requestId &&
              !log.correlationId &&
              log.durationMs == null
          "
          class="text-muted-foreground text-sm"
        >
          {{ t('admin.audit.requestDetails.noDetails') }}
        </div>
      </div>
    </CardContent>
  </Card>
</template>
