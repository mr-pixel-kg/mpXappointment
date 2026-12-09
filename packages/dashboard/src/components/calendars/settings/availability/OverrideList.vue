<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { CalendarDays, Pencil, Trash2 } from 'lucide-vue-next';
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

function rangeFor(override: AvailabilityOverride): string {
  return formatOverrideRange(override, t('calendars.settings.availability.overrides.allDay'));
}

const sections = computed(() =>
  [
    {
      key: 'upcoming',
      label: t('calendars.settings.availability.overrides.upcoming'),
      items: grouped.value.upcoming,
    },
    {
      key: 'past',
      label: t('calendars.settings.availability.overrides.past'),
      items: visiblePast.value,
    },
  ].filter((section) => section.items.length > 0),
);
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

    <div
      v-else
      class="space-y-6"
    >
      <section
        v-for="section in sections"
        :key="section.key"
        class="space-y-2"
      >
        <h4 class="text-muted-foreground text-xs font-medium">
          {{ section.label }}
        </h4>
        <ul class="divide-y rounded-lg border">
          <li
            v-for="override in section.items"
            :key="override.id"
            class="flex items-center justify-between gap-3 px-4 py-3"
            :class="{ 'text-muted-foreground': section.key === 'past' }"
          >
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <span class="truncate text-sm font-medium">{{ override.title || rangeFor(override) }}</span>
                <Badge variant="outline">
                  {{
                    override.isAvailable
                      ? t('calendars.settings.availability.overrides.available')
                      : t('calendars.settings.availability.overrides.unavailable')
                  }}
                </Badge>
              </div>
              <p
                v-if="override.title"
                class="text-muted-foreground truncate text-sm"
              >
                {{ rangeFor(override) }}
              </p>
            </div>

            <div class="flex shrink-0 items-center gap-1">
              <Button
                v-if="section.key === 'upcoming'"
                variant="ghost"
                size="icon-sm"
                :disabled="disabled"
                :aria-label="t('common.actions.edit')"
                @click="emit('edit', override)"
              >
                <Pencil />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                :disabled="disabled"
                :aria-label="t('common.actions.delete')"
                @click="emit('remove', override)"
              >
                <Trash2 />
              </Button>
            </div>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>
