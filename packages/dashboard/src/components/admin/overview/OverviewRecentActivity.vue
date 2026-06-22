<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import {
  Check,
  X,
  ArrowRight,
  User,
  Bot,
  Server,
  HelpCircle,
  Clock,
  ChevronRight,
  Dot,
} from 'lucide-vue-next';
import type { AuditLogResponseDto } from '@/types';
import { AuditStatus, ActorType, AuditLogSortField } from '@/types';
import { formatRelativeTime } from '@/utils/formatRelativeTime';
import { auditApi } from '@/api/audit.api';
import { buildReturnState } from '@/composables/useReturnNavigation';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';

const emit = defineEmits<{
  viewAll: [];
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

const recentActivity = ref<AuditLogResponseDto[]>([]);
const loading = ref(true);

function getActorDisplay(log: AuditLogResponseDto): string {
  if (log.actor) return log.actor.username;
  if (log.actorType === ActorType.SYSTEM) return t('admin.audit.actorSystem');
  if (log.actorType === ActorType.SERVICE) return t('admin.audit.actorService');
  return log.actorId ?? t('admin.audit.actorUnknown');
}

function getActorIcon(log: AuditLogResponseDto) {
  if (log.actor || log.actorType === ActorType.USER) return User;
  if (log.actorType === ActorType.SYSTEM) return Bot;
  if (log.actorType === ActorType.SERVICE) return Server;
  return HelpCircle;
}

function formatEventType(eventType: string): string {
  return eventType
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\b\w/g, (l) => l.toUpperCase());
}

function getEventAction(eventType: string): { verb: string; color: string } {
  const type = eventType.toLowerCase();
  if (type.includes('create') || type.includes('add')) {
    return { verb: 'created', color: 'text-green-600' };
  }
  if (type.includes('update') || type.includes('edit') || type.includes('modify')) {
    return { verb: 'updated', color: 'text-blue-600' };
  }
  if (type.includes('delete') || type.includes('remove')) {
    return { verb: 'deleted', color: 'text-red-600' };
  }
  if (type.includes('login') || type.includes('auth')) {
    return { verb: 'authenticated', color: 'text-purple-600' };
  }
  if (type.includes('logout')) {
    return { verb: 'logged out', color: 'text-orange-600' };
  }
  if (type.includes('invite')) {
    return { verb: 'invited', color: 'text-indigo-600' };
  }
  if (type.includes('join')) {
    return { verb: 'joined', color: 'text-teal-600' };
  }
  if (type.includes('leave')) {
    return { verb: 'left', color: 'text-amber-600' };
  }
  return { verb: 'performed', color: 'text-gray-600' };
}

const groupedActivity = computed(() => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);

  const groups: { label: string; events: AuditLogResponseDto[] }[] = [];
  const todayEvents: AuditLogResponseDto[] = [];
  const yesterdayEvents: AuditLogResponseDto[] = [];
  const olderEvents: AuditLogResponseDto[] = [];

  for (const event of recentActivity.value) {
    const eventDate = new Date(event.createdAt);
    if (eventDate >= today) {
      todayEvents.push(event);
    } else if (eventDate >= yesterday) {
      yesterdayEvents.push(event);
    } else {
      olderEvents.push(event);
    }
  }

  if (todayEvents.length > 0) {
    groups.push({ label: t('admin.overview.today'), events: todayEvents });
  }
  if (yesterdayEvents.length > 0) {
    groups.push({ label: t('admin.overview.yesterday'), events: yesterdayEvents });
  }
  if (olderEvents.length > 0) {
    groups.push({ label: t('admin.overview.earlier'), events: olderEvents });
  }

  return groups;
});

async function fetchRecentActivity() {
  loading.value = true;
  try {
    const response = await auditApi.findAll({
      limit: 10,
      sortBy: AuditLogSortField.CREATED_AT,
      sortOrder: 'desc',
    });
    recentActivity.value = response.items;
  } catch (error) {
    console.error('Failed to fetch recent activity:', error);
  } finally {
    loading.value = false;
  }
}

onMounted(fetchRecentActivity);
</script>

<template>
  <Card>
    <CardHeader class="flex flex-row items-center justify-between pb-2">
      <div>
        <CardTitle>{{ t('admin.overview.recentActivity') }}</CardTitle>
        <CardDescription>{{ t('admin.overview.recentActivityDescription') }}</CardDescription>
      </div>
      <Button
        variant="outline"
        size="sm"
        @click="emit('viewAll')"
      >
        {{ t('admin.overview.viewAll') }}
        <ArrowRight class="ml-2 h-4 w-4" />
      </Button>
    </CardHeader>
    <CardContent>
      <div
        v-if="loading"
        class="space-y-4"
      >
        <div
          v-for="i in 5"
          :key="i"
          class="flex items-start gap-4"
        >
          <Skeleton class="h-10 w-10 rounded-full" />
          <div class="flex-1 space-y-2">
            <Skeleton class="h-4 w-3/4" />
            <Skeleton class="h-3 w-1/2" />
          </div>
          <Skeleton class="h-6 w-16" />
        </div>
      </div>

      <div
        v-else-if="recentActivity.length === 0"
        class="text-muted-foreground flex flex-col items-center justify-center py-12 text-center"
      >
        <Clock class="text-muted-foreground/50 mb-3 h-12 w-12" />
        <p class="text-sm font-medium">
          {{ t('admin.overview.noActivity') }}
        </p>
        <p class="text-xs">
          {{ t('admin.overview.noActivityHint') }}
        </p>
      </div>

      <div
        v-else
        class="space-y-6"
      >
        <div
          v-for="group in groupedActivity"
          :key="group.label"
        >
          <div class="mb-3 flex items-center gap-2">
            <span class="text-muted-foreground text-xs font-medium tracking-wider uppercase">
              {{ group.label }}
            </span>
            <Separator class="flex-1" />
          </div>

          <div class="space-y-1">
            <div
              v-for="event in group.events"
              :key="event.id"
              class="hover:bg-muted/50 group flex cursor-pointer items-start gap-3 rounded-lg p-3 transition-colors"
              @click="navigateToAuditDetail(event.id)"
            >
              <Avatar class="h-9 w-9 shrink-0">
                <AvatarFallback
                  :class="[
                    event.actorType === ActorType.SYSTEM
                      ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400'
                      : event.actorType === ActorType.SERVICE
                        ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                        : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
                  ]"
                >
                  <component
                    :is="getActorIcon(event)"
                    class="h-4 w-4"
                  />
                </AvatarFallback>
              </Avatar>

              <div class="min-w-0 flex-1">
                <div class="flex items-start justify-between gap-2">
                  <p class="text-sm leading-snug">
                    <span class="font-medium">{{ getActorDisplay(event) }}</span>
                    <span class="text-muted-foreground">
                      {{ ' ' }}{{ getEventAction(event.eventType).verb }}{{ ' ' }}
                    </span>
                    <span class="font-medium">{{ event.resourceName ?? event.resourceType }}</span>
                  </p>

                  <Badge
                    :variant="event.status === AuditStatus.SUCCESS ? 'secondary' : 'destructive'"
                    :class="[
                      'shrink-0 gap-1 px-1.5 py-0.5 text-xs',
                      event.status === AuditStatus.SUCCESS
                        ? 'border-green-500/50 bg-green-500/10 text-green-600 dark:text-green-400'
                        : '',
                    ]"
                  >
                    <Check
                      v-if="event.status === AuditStatus.SUCCESS"
                      class="h-3 w-3"
                    />
                    <X
                      v-else
                      class="h-3 w-3"
                    />
                  </Badge>
                </div>

                <div class="mt-1 flex items-center gap-3 text-xs">
                  <span class="text-muted-foreground">
                    {{ formatEventType(event.eventType) }}
                  </span>
                  <span class="text-muted-foreground/50"><Dot /></span>
                  <span class="text-muted-foreground">
                    {{ event.resourceType }}
                  </span>
                  <span class="text-muted-foreground/50"><Dot /></span>
                  <span class="text-muted-foreground">
                    {{ formatRelativeTime(event.createdAt) }}
                  </span>
                </div>

                <p
                  v-if="event.status === AuditStatus.FAILURE && event.errorMessage"
                  class="mt-1.5 truncate text-xs text-red-600 dark:text-red-400"
                >
                  {{ event.errorMessage }}
                </p>
              </div>

              <ChevronRight
                class="text-muted-foreground/0 group-hover:text-muted-foreground mt-1 h-4 w-4 shrink-0 transition-colors"
              />
            </div>
          </div>
        </div>
      </div>
    </CardContent>
  </Card>
</template>
