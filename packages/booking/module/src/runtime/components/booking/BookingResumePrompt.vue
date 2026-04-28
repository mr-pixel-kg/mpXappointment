<script setup lang="ts">
import { useBookingPersistence, useI18n } from '#imports';
import { History } from 'lucide-vue-next';

const { t } = useI18n();
const persistence = useBookingPersistence();
</script>

<template>
  <ClientOnly>
    <AlertDialog :open="persistence.hasResumable.value">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle class="flex items-center gap-2">
            <History class="text-muted-foreground h-5 w-5" aria-hidden="true" />
            {{ t('publicBooking.resume.title') }}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {{ t('publicBooking.resume.description') }}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div class="text-muted-foreground space-y-1 text-sm">
          <p v-if="persistence.savedAgo.value">
            {{ t('publicBooking.resume.savedAgo', { time: persistence.savedAgo.value }) }}
          </p>
          <p v-if="persistence.totalSteps.value > 1">
            {{
              t('publicBooking.resume.stepInfo', {
                step: persistence.stepNumber.value,
                total: persistence.totalSteps.value,
              })
            }}
          </p>
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel @click="persistence.discard">
            {{ t('publicBooking.resume.discard') }}
          </AlertDialogCancel>
          <AlertDialogAction @click="persistence.restore">
            {{ t('publicBooking.resume.restore') }}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </ClientOnly>
</template>
