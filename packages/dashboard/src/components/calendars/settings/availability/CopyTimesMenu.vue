<script setup lang="ts">
import { ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Copy } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { DAY_KEYS, WEEKDAY_KEYS, type DayKey } from '@/lib/availability/slots';

const { t } = useI18n();

const props = defineProps<{
  sourceDay: DayKey;
  dayLabels: Record<DayKey, string>;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  copy: [targets: DayKey[]];
}>();

const open = ref(false);
const selected = ref<Set<DayKey>>(new Set());

const targetDays = computed(() => DAY_KEYS.filter((day) => day !== props.sourceDay));

const weekdayTargets = computed(() => WEEKDAY_KEYS.filter((day) => day !== props.sourceDay));

function toggleDay(day: DayKey, value: boolean) {
  const next = new Set(selected.value);
  if (value) {
    next.add(day);
  } else {
    next.delete(day);
  }
  selected.value = next;
}

function selectWeekdays() {
  selected.value = new Set(weekdayTargets.value);
}

function selectAll() {
  selected.value = new Set(targetDays.value);
}

function apply() {
  if (selected.value.size === 0) {
    open.value = false;
    return;
  }
  emit('copy', [...selected.value]);
  selected.value = new Set();
  open.value = false;
}

function onOpenChange(value: boolean) {
  open.value = value;
  if (!value) {
    selected.value = new Set();
  }
}
</script>

<template>
  <DropdownMenu
    :open="open"
    @update:open="onOpenChange"
  >
    <DropdownMenuTrigger as-child>
      <Button
        variant="ghost"
        size="icon"
        class="text-muted-foreground hover:text-foreground h-8 w-8"
        :disabled="disabled"
        :title="t('calendars.settings.availability.copyTimes')"
      >
        <Copy class="h-4 w-4" />
        <span class="sr-only">{{ t('calendars.settings.availability.copyTimes') }}</span>
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent
      align="end"
      class="w-56"
    >
      <DropdownMenuLabel>{{ t('calendars.settings.availability.copyTimes') }}</DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownMenuCheckboxItem
        v-for="day in targetDays"
        :key="day"
        :model-value="selected.has(day)"
        @update:model-value="(value) => toggleDay(day, value)"
        @select="(event: Event) => event.preventDefault()"
      >
        {{ dayLabels[day] }}
      </DropdownMenuCheckboxItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem @select="(event: Event) => { event.preventDefault(); selectWeekdays(); }">
        {{ t('calendars.settings.availability.copyTo.weekdays') }}
      </DropdownMenuItem>
      <DropdownMenuItem @select="(event: Event) => { event.preventDefault(); selectAll(); }">
        {{ t('calendars.settings.availability.copyTo.allDays') }}
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem
        :disabled="selected.size === 0"
        class="text-primary font-medium"
        @select="apply"
      >
        {{ t('calendars.settings.availability.copyTimesApply') }}
        <span
          v-if="selected.size > 0"
          class="ml-auto text-xs"
        >{{ selected.size }}</span>
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
