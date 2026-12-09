<script setup lang="ts">
import { useI18n } from '#imports';
import { CheckCircle2, Clock, Mail } from 'lucide-vue-next';

defineProps<{
  calendarName?: string;
  isConfirmed: boolean;
  participants?: string[] | null;
}>();

const { t } = useI18n();
</script>

<template>
  <article>
    <Card>
      <CardHeader class="text-center">
        <div
          class="bg-primary/10 mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full"
        >
          <CheckCircle2 v-if="isConfirmed" class="text-primary h-8 w-8" />
          <Mail v-else class="text-primary h-8 w-8" />
        </div>
        <CardTitle class="text-2xl">
          {{ t('publicBooking.success.title') }}
        </CardTitle>
        <CardDescription>
          {{
            isConfirmed ? t('publicBooking.success.confirmed') : t('publicBooking.success.pending')
          }}
        </CardDescription>
      </CardHeader>
      <CardContent class="space-y-4">
        <div v-if="calendarName || participants?.length" class="space-y-3 rounded-lg border p-4">
          <div class="text-muted-foreground flex items-center gap-2">
            <Clock class="h-4 w-4" />
            <span class="text-sm font-medium">
              {{ t('publicBooking.success.appointmentDetails') }}
            </span>
          </div>
          <div class="grid gap-2 text-sm">
            <div v-if="participants?.length" class="flex justify-between gap-4">
              <span class="text-muted-foreground">
                {{ t('publicBooking.group.participants') }}
              </span>
              <ul class="text-right font-medium">
                <li v-for="(name, index) in participants" :key="`${index}-${name}`">
                  {{ name }}
                </li>
              </ul>
            </div>
            <div v-else class="flex justify-between">
              <span class="text-muted-foreground">
                {{ t('publicBooking.success.calendar') }}
              </span>
              <span class="font-medium">{{ calendarName }}</span>
            </div>
          </div>
        </div>

        <p v-if="!isConfirmed" class="text-muted-foreground text-center text-sm">
          {{ t('publicBooking.success.checkEmail') }}
        </p>
      </CardContent>
    </Card>
  </article>
</template>
