<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import { AlertTriangle, ExternalLink, Server } from 'lucide-vue-next';
import type { BookingInstanceResponseDto } from '@/types';
import { BookingInstanceStatus } from '@/types';
import { formatRelativeTime } from '@/utils/formatRelativeTime';
import { buildReturnState } from '@/composables/useReturnNavigation';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

const props = defineProps<{
  instance: BookingInstanceResponseDto;
}>();

const { t, te } = useI18n();

const failingChecks = computed(() =>
  Object.entries(props.instance.healthChecks ?? {})
    .filter(([, check]) => check.status !== 'ok')
    .map(([name, check]) => ({
      name,
      label: te(`admin.bookingRegistry.fields.checks.${name}`)
        ? t(`admin.bookingRegistry.fields.checks.${name}`)
        : name,
      message: check.message,
    })),
);
const route = useRoute();
const router = useRouter();

function getStatusVariant(status: BookingInstanceStatus) {
  switch (status) {
    case BookingInstanceStatus.HEALTHY:
    case BookingInstanceStatus.UNHEALTHY:
      return 'secondary';
    case BookingInstanceStatus.DEAD:
      return 'destructive';
    case BookingInstanceStatus.DEREGISTERED:
    default:
      return 'outline';
  }
}

function getStatusClass(status: BookingInstanceStatus) {
  switch (status) {
    case BookingInstanceStatus.HEALTHY:
      return 'border-green-500/50 bg-green-500/10 text-green-600';
    case BookingInstanceStatus.UNHEALTHY:
      return 'border-yellow-500/50 bg-yellow-500/10 text-yellow-600';
    case BookingInstanceStatus.DEREGISTERED:
      return 'text-muted-foreground';
    default:
      return '';
  }
}

function navigateToOrganization(organizationId: string) {
  router.push({
    name: 'admin-organization-detail',
    params: { organizationId },
    state: buildReturnState(route),
  });
}
</script>

<template>
  <Card>
    <CardHeader class="flex flex-row items-start justify-between">
      <div class="flex items-center gap-2">
        <Server class="text-muted-foreground h-5 w-5" />
        <div>
          <CardTitle>{{ t('admin.bookingRegistry.detail.title') }}</CardTitle>
          <CardDescription>{{ t('admin.bookingRegistry.detail.description') }}</CardDescription>
        </div>
      </div>
    </CardHeader>
    <CardContent class="space-y-4">
      <div class="flex items-center gap-4">
        <div>
          <h3 class="font-mono text-lg font-semibold">
            {{ instance.instanceId }}
          </h3>
          <p
            v-if="instance.organization"
            class="text-muted-foreground text-sm"
          >
            {{ instance.organization.name }}
          </p>
        </div>
      </div>

      <Alert
        v-if="failingChecks.length > 0"
        variant="destructive"
      >
        <AlertTriangle />
        <AlertTitle>{{ t('admin.bookingRegistry.fields.failingChecks') }}</AlertTitle>
        <AlertDescription>
          <p>{{ t('admin.bookingRegistry.fields.failingChecksDescription') }}</p>
          <ul class="list-inside list-disc">
            <li
              v-for="check in failingChecks"
              :key="check.name"
            >
              {{ check.label }}<template v-if="check.message">
                : <span class="font-mono text-xs">{{ check.message }}</span>
              </template>
            </li>
          </ul>
        </AlertDescription>
      </Alert>

      <Separator />

      <div class="grid gap-3">
        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{
            t('admin.bookingRegistry.fields.organization')
          }}</span>
          <Button
            v-if="instance.organization"
            variant="link"
            class="h-auto p-0"
            @click="navigateToOrganization(instance.organization.id)"
          >
            {{ instance.organization.name }} ({{ instance.organization.slug }})
            <ExternalLink class="ml-1 h-3 w-3" />
          </Button>
          <span
            v-else
            class="text-muted-foreground text-sm"
          >{{
            t('admin.bookingRegistry.fields.noOrganization')
          }}</span>
        </div>

        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{
            t('admin.bookingRegistry.fields.instanceVersion')
          }}</span>
          <code class="font-mono text-sm font-medium">{{ instance.instanceVersion }}</code>
        </div>

        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{
            t('admin.bookingRegistry.fields.bookingModuleVersion')
          }}</span>
          <code class="font-mono text-sm font-medium">{{ instance.bookingModuleVersion }}</code>
        </div>

        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{
            t('admin.bookingRegistry.fields.baseUrl')
          }}</span>
          <a
            :href="instance.baseUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1 text-sm font-medium hover:underline"
          >
            {{ instance.baseUrl }}
            <ExternalLink class="h-3 w-3" />
          </a>
        </div>

        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{
            t('admin.bookingRegistry.fields.status')
          }}</span>
          <Badge
            :variant="getStatusVariant(instance.status)"
            :class="getStatusClass(instance.status)"
          >
            {{ t(`admin.bookingRegistry.status.${instance.status}`) }}
          </Badge>
        </div>

        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{
            t('admin.bookingRegistry.fields.registeredAt')
          }}</span>
          <span class="text-sm font-medium">{{ formatRelativeTime(instance.registeredAt) }}</span>
        </div>

        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{
            t('admin.bookingRegistry.fields.lastHeartbeat')
          }}</span>
          <span class="text-sm font-medium">{{ formatRelativeTime(instance.lastHeartbeat) }}</span>
        </div>

        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{
            t('admin.bookingRegistry.fields.created')
          }}</span>
          <span class="text-sm font-medium">{{ formatRelativeTime(instance.createdAt) }}</span>
        </div>

        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{
            t('admin.bookingRegistry.fields.updated')
          }}</span>
          <span class="text-sm font-medium">{{ formatRelativeTime(instance.updatedAt) }}</span>
        </div>
      </div>
    </CardContent>
  </Card>
</template>
