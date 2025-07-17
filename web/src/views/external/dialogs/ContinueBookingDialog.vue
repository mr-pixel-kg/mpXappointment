<template>
  <Dialog :open="open" @update:open="$emit('update:open', $event)">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle class="flex items-center gap-2 text-lg font-semibold">
          <AlertTriangle class="h-5 w-5 text-yellow-500" />
          Resume Booking?
        </DialogTitle>
        <DialogDescription class="text-muted-foreground mt-1">
          We found a previous booking in progress. Would you like to continue
          where you left off or start a new booking?
        </DialogDescription>
      </DialogHeader>

      <div class="flex justify-end space-x-2 mt-6">
        <Button
          variant="outline"
          @click="
            $emit('startNew');
            $emit('update:open', false);
          "
          >Start Over</Button
        >
        <Button @click="$emit('update:open', false)">Continue</Button>
      </div>
    </DialogContent>
  </Dialog>
</template>

<script setup>
import { AlertTriangle } from "lucide-vue-next";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

defineProps({
  open: Boolean,
});

defineEmits(["update:open", "startNew"]);
</script>
