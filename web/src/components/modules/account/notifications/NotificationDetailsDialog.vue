<template>
  <Dialog v-model:open="open">
    <DialogContent class="max-w-lg">
      <DialogHeader>
        <DialogTitle>Notification Details</DialogTitle>
        <DialogDescription>
          Details for notification <strong>{{ notification.title }}</strong>
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-4 mt-4">
        <p><strong>Type:</strong> {{ notification.type }}</p>
        <p><strong>Priority:</strong> {{ notification.priority }}</p>
        <p><strong>Message:</strong></p>
        <p class="whitespace-pre-wrap">{{ notification.message }}</p>
        <p>
          <strong>Created at:</strong> {{ formatDate(notification.createdAt) }}
        </p>
        <p v-if="notification.readAt">
          <strong>Read at:</strong> {{ formatDate(notification.readAt) }}
        </p>
      </div>

      <DialogFooter class="mt-6">
        <Button variant="default" @click="close">Close</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";

import type { Notification } from "@/services/notification.service";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

const props = defineProps<{
  notification: Notification;
  modelValue: boolean;
}>();

const emit = defineEmits<{
  (e: "update:modelValue", value: boolean): void;
}>();

const open = ref(props.modelValue);

watch(
  () => props.modelValue,
  (val) => {
    open.value = val;
  },
);

watch(open, (val) => {
  emit("update:modelValue", val);
});

const close = () => {
  open.value = false;
};

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleString();
};
</script>
