<script setup lang="ts">
import { defineProps, defineEmits } from "vue";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

defineProps<{
  open: boolean;
  title?: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
}>();
const emit = defineEmits(["update:open", "confirm", "cancel"]);

function updateOpen(value: boolean) {
  emit("update:open", value);
}

function onConfirm() {
  emit("confirm");
  emit("update:open", false);
}
</script>

<template>
  <Dialog :open="open" @update:open="updateOpen">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{{ title || "Confirm" }}</DialogTitle>
        <DialogDescription>
          {{ message || "Are you sure you want to proceed?" }}
        </DialogDescription>
      </DialogHeader>
      <DialogFooter class="space-x-2">
        <Button variant="outline" @click="updateOpen(false)">{{
          cancelText || "Cancel"
        }}</Button>
        <Button variant="destructive" @click="onConfirm">{{
          confirmText || "Confirm"
        }}</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
