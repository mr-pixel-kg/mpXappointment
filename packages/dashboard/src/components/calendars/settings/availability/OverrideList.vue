<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { CalendarDays, Clock, Edit2, Trash2 } from 'lucide-vue-next';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { formatOverrideRange, splitOverridesByTime } from '@/lib/availability/overrides';
import type { AvailabilityOverride } from '@/types';

const { t } = useI18n();

const props = defineProps<{
  overrides: AvailabilityOverride[];
  showPast: boolean;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  edit: [override: AvailabilityOverride];
  remove: [override: AvailabilityOverride];
}>();

function nowLocal(): string {
  const now = new Date();
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}:00`;
}

const grouped = computed(() => splitOverridesByTime(props.overrides, nowLocal()));

const visiblePast = computed(() => (props.showPast ? grouped.value.past : []));

const isEmpty = computed(
  () => grouped.value.upcoming.length === 0 && visiblePast.value.length === 0,
);

function labelFor(override: AvailabilityOverride): string {
  if (override.title) return override.title;
  return override.isAvailable
    ? t('calendars.settings.availability.overrides.extraAvailability')
    : t('calendars.settings.availability.overrides.blocked');
}
</script>

<template>
  <div>
    <Empty
      v-if="isEmpty"
      class="py-10"
    >
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <CalendarDays />
        </EmptyMedia>
        <EmptyTitle>{{ t('calendars.settings.availability.overrides.noOverrides') }}</EmptyTitle>
        <EmptyDescription>
          {{ t('calendars.settings.availability.overrides.noOverridesDescription') }}
        </EmptyDescription>
      </EmptyHeader>
    </Empty>

    <div v-else>
      <div class="space-y-6">
        <div
          v-if="grouped.upcoming.length > 0"
          class="space-y-3"
        >
          <h4 class="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
            {{ t('calendars.settings.availability.overrides.upcoming') }}
          </h4>
          <div
            v-for="override in grouped.upcoming"
            :key="override.id"
            class="flex items-center justify-between gap-3 rounded-lg border p-4"
            :class="override.isAvailable ? 'border-l-4 border-l-green-500' : 'border-l-4 border-l-red-500'"
          >
            <div class="min-w-0 space-y-1">
              <div class="flex items-center gap-2">
                <span class="truncate font-medium">{{ labelFor(override) }}</span>
                <Badge :variant="override.isAvailable ? 'default' : 'destructive'">
                  {{
                    override.isAvailable
                      ? t('calendars.settings.availability.overrides.available')
                      : t('calendars.settings.availability.overrides.unavailable')
                  }}
                </Badge>
              </div>
              <div class="text-muted-foreground flex items-center gap-1 text-sm">
                <Clock class="h-3 w-3 shrink-0" />
                <span class="truncate">{{ formatOverrideRange(override, t('calendars.settings.availability.overrides.allDay')) }}</span>
              </div>
            </div>

            <div class="flex shrink-0 items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                :disabled="disabled"
                @click="emit('edit', override)"
              >
                <Edit2 class="h-4 w-4" />
                <span class="sr-only">{{ t('common.actions.edit') }}</span>
              </Button>
              <Button
                variant="ghost"
                size="icon"
                :disabled="disabled"
                @click="emit('remove', override)"
              >
                <Trash2 class="h-4 w-4" />
                <span class="sr-only">{{ t('common.actions.delete') }}</span>
              </Button>
            </div>
          </div>
        </div>

        <div
          v-if="visiblePast.length > 0"
          class="space-y-3"
        >
          <h4 class="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
            {{ t('calendars.settings.availability.overrides.past') }}
          </h4>
          <div
            v-for="override in visiblePast"
            :key="override.id"
            class="flex items-center justify-between gap-3 rounded-lg border p-4 opacity-60"
            :class="override.isAvailable ? 'border-l-4 border-l-green-500' : 'border-l-4 border-l-red-500'"
          >
            <div class="min-w-0 space-y-1">
              <div class="flex items-center gap-2">
                <span class="truncate font-medium">{{ labelFor(override) }}</span>
                <Badge :variant="override.isAvailable ? 'default' : 'destructive'">
                  {{
                    override.isAvailable
                      ? t('calendars.settings.availability.overrides.available')
                      : t('calendars.settings.availability.overrides.unavailable')
                  }}
                </Badge>
              </div>
              <div class="text-muted-foreground flex items-center gap-1 text-sm">
                <Clock class="h-3 w-3 shrink-0" />
                <span class="truncate">{{ formatOverrideRange(override, t('calendars.settings.availability.overrides.allDay')) }}</span>
              </div>
            </div>

            <div class="flex shrink-0 items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                :disabled="disabled"
                @click="emit('remove', override)"
              >
                <Trash2 class="h-4 w-4" />
                <span class="sr-only">{{ t('common.actions.delete') }}</span>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
