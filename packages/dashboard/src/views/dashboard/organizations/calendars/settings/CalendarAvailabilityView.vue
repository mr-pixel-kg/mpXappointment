<script setup lang="ts">
import { Card, CardContent } from '@/components/ui/card';
import { AvailabilitySettings } from '@/components/calendars/settings';
import { useCalendarPermissions } from '@/composables/useCalendarPermissions';

const { canEditCalendar } = useCalendarPermissions();
</script>

<template>
  <Card>
    <CardContent>
      <AvailabilitySettings :disabled="!canEditCalendar" />
    </CardContent>
  </Card>
</template>
