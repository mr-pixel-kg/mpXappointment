<script setup lang="ts">
import type { Component } from 'vue';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { ExternalLink } from 'lucide-vue-next';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export type StatusTone = 'danger' | 'warning' | 'info' | 'success';

const props = defineProps<{
  tone: StatusTone;
  icon: Component;
  label: string;
  title?: string;
  description?: string | null;
}>();

const { t } = useI18n();
const statusPageUrl = import.meta.env.DASHBOARD_STATUS_URL || null;

const tones: Record<
  StatusTone,
  { trigger: string; badge: 'destructive' | 'warning' | 'info' | 'success' }
> = {
  danger: { trigger: 'bg-red-600 ring-red-600/30', badge: 'destructive' },
  warning: { trigger: 'bg-amber-500 ring-amber-500/30', badge: 'warning' },
  info: { trigger: 'bg-blue-500 ring-blue-500/30', badge: 'info' },
  success: { trigger: 'bg-green-500 ring-green-500/30', badge: 'success' },
};

const tone = computed(() => tones[props.tone]);
</script>

<template>
  <div>
    <HoverCard
      :open-delay="100"
      :close-delay="200"
    >
      <HoverCardTrigger as-child>
        <button
          type="button"
          :aria-label="props.title ?? props.label"
          class="focus-visible:ring-offset-background flex size-10 items-center justify-center rounded-full shadow-md ring-2 transition-shadow duration-200 hover:shadow-lg focus-visible:ring-offset-2 focus-visible:outline-none"
          :class="tone.trigger"
        >
          <component
            :is="props.icon"
            class="size-4 text-white"
          />
        </button>
      </HoverCardTrigger>

      <HoverCardContent
        side="left"
        align="start"
        :side-offset="8"
        class="w-72 space-y-3"
      >
        <div class="flex items-center justify-between gap-2">
          <Badge :variant="tone.badge">
            {{ props.label }}
          </Badge>
          <slot name="aside" />
        </div>

        <div v-if="props.title">
          <h4 class="text-sm leading-tight font-semibold">
            {{ props.title }}
          </h4>
          <p
            v-if="props.description"
            class="text-muted-foreground mt-1.5 text-xs leading-relaxed"
          >
            {{ props.description }}
          </p>
        </div>

        <slot />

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
            <ExternalLink class="size-3" />
          </a>
        </Button>
      </HoverCardContent>
    </HoverCard>
  </div>
</template>
