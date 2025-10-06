<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";

import AppointmentEventDrawer from "./event-info/AppointmentEventDrawer.vue";
import AppointmentEventDropdown from "./event-info/AppointmentEventDropdown.vue";

defineProps<{
  event: any | null;
  position: { x: number; y: number } | null;
}>();

const emit = defineEmits<{
  (e: "cancelled"): void;
  (e: "close"): void;
}>();

const isMobile = ref(false);

function checkMobile() {
  isMobile.value = window.matchMedia("(max-width: 768px)").matches;
}

onMounted(() => {
  checkMobile();
  window.addEventListener("resize", checkMobile);
});

onUnmounted(() => {
  window.removeEventListener("resize", checkMobile);
});
</script>

<template>
  <component
    :is="isMobile ? AppointmentEventDrawer : AppointmentEventDropdown"
    :event="event"
    :position="position"
    @cancelled="emit('cancelled')"
    @close="emit('close')"
  />
</template>
