<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { PowerOff } from 'lucide-vue-next';
import type { BookingInstanceResponseDto } from '@/types';
import { BookingInstanceStatus } from '@/types';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

defineProps<{
  instance: BookingInstanceResponseDto;
  isUpdating: boolean;
}>();

const emit = defineEmits<{
  decommission: [];
}>();

const { t } = useI18n();
</script>

<template>
  <Card
    v-if="instance.status !== BookingInstanceStatus.DEREGISTERED"
    class="border-destructive/50"
  >
    <CardHeader>
      <CardTitle class="text-destructive">
        {{
          t('admin.bookingRegistry.fields.dangerZone')
        }}
      </CardTitle>
      <CardDescription>{{ t('admin.bookingRegistry.fields.dangerDescription') }}</CardDescription>
    </CardHeader>
    <CardContent>
      <div class="space-y-4">
        <div class="border-destructive/50 flex items-center justify-between rounded-lg border p-4">
          <div>
            <h4 class="font-medium">
              {{ t('admin.bookingRegistry.actions.decommission') }}
            </h4>
            <p class="text-muted-foreground text-sm">
              {{ t('admin.bookingRegistry.fields.dangerDescription') }}
            </p>
          </div>
          <Button
            variant="destructive"
            :disabled="isUpdating"
            @click="emit('decommission')"
          >
            <PowerOff class="mr-2 h-4 w-4" />
            {{ t('admin.bookingRegistry.actions.decommission') }}
          </Button>
        </div>
      </div>
    </CardContent>
  </Card>
</template>
