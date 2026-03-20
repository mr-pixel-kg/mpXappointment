<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  AlertTriangle,
  AlertCircle,
  Info,
  Megaphone,
  Clock,
  RefreshCw,
  ExternalLink,
} from 'lucide-vue-next';
import type { Component } from 'vue';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatRelativeTime } from '@/utils/formatRelativeTime';
import type { Incident, IncidentStyle } from '@/types/status.types';

const props = defineProps<{
  incident: Incident;
}>();

const { t } = useI18n();
const statusPageUrl = computed(() => import.meta.env.DASHBOARD_STATUS_URL || null);

const styleConfigs: Record<
  IncidentStyle,
  {
    bg: string;
    ring: string;
    variant: 'destructive' | 'default' | 'secondary' | 'warning' | 'info' | 'success' | 'outline';
    icon: Component;
  }
> = {
  danger: {
    bg: 'bg-red-600',
    ring: 'ring-red-600/30',
    variant: 'destructive',
    icon: AlertTriangle,
  },
  warning: { bg: 'bg-amber-500', ring: 'ring-amber-500/30', variant: 'warning', icon: AlertCircle },
  info: { bg: 'bg-primary', ring: 'ring-primary/30', variant: 'default', icon: Info },
  primary: { bg: 'bg-green-500', ring: 'ring-green-500/30', variant: 'success', icon: Megaphone },
};

const config = computed(() => styleConfigs[props.incident.style] || styleConfigs.info);

const badgeLabel = computed(() => t(`status.incident.badge.${props.incident.style}`));
</script>

<template>
  <div>
    <HoverCard
      :open-delay="100"
      :close-delay="200"
    >
      <HoverCardTrigger as-child>
        <button
          class="focus-visible:ring-offset-background flex h-10 w-10 items-center justify-center rounded-full shadow-md ring-2 transition-shadow duration-200 hover:shadow-lg focus-visible:ring-offset-2 focus-visible:outline-none"
          :class="[config.bg, config.ring]"
        >
          <component
            :is="config.icon"
            class="h-4 w-4 text-white"
          />
        </button>
      </HoverCardTrigger>

      <HoverCardContent
        side="left"
        align="start"
        :side-offset="8"
        class="w-72"
      >
        <div class="space-y-3">
          <div class="flex items-start justify-between gap-2">
            <Badge
              :variant="config.variant"
              class="text-[10px] uppercase"
            >
              {{ badgeLabel }}
            </Badge>
          </div>

          <div>
            <h4 class="text-sm leading-tight font-semibold">
              {{ incident.title }}
            </h4>
            <p
              v-if="incident.content"
              class="text-muted-foreground mt-1.5 text-xs leading-relaxed"
            >
              {{ incident.content }}
            </p>
          </div>

          <div class="text-muted-foreground space-y-1 border-t pt-3 text-xs">
            <div class="flex items-center gap-2">
              <Clock class="h-3 w-3" />
              <span>{{ t('status.incident.created') }}:
                {{ formatRelativeTime(incident.createdAt) }}</span>
            </div>
            <div
              v-if="incident.updatedAt"
              class="flex items-center gap-2"
            >
              <RefreshCw class="h-3 w-3" />
              <span>{{ t('status.incident.lastUpdate') }}:
                {{ formatRelativeTime(incident.updatedAt) }}</span>
            </div>
          </div>

          <Button
            v-if="statusPageUrl"
            variant="outline"
            size="sm"
            class="w-full"
            as-child
          >
            <a
              :href="statusPageUrl"
              target="_blank"
              rel="noopener noreferrer"
            >
              {{ t('status.viewStatusPage') }}
              <ExternalLink class="ml-2 h-3 w-3" />
            </a>
          </Button>
        </div>
      </HoverCardContent>
    </HoverCard>
  </div>
</template>
