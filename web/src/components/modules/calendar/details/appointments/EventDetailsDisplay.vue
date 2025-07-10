<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted } from "vue";

import AppointmentEventDrawer from "./event-info/AppointmentEventDrawer.vue";
import AppointmentEventDropdown from "./event-info/AppointmentEventDropdown.vue";

const props = defineProps<{
  event: any | null;
  position: { x: number; y: number } | null;
}>();

const openInternal = ref(false);
const isMobile = ref(false);

function checkMobile() {
  isMobile.value = window.matchMedia("(max-width: 768px)").matches;
}

watch(
  () => props.position,
  (pos) => {
    openInternal.value = !!pos;
  },
  { immediate: true },
);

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
    v-model:open="openInternal"
    :event="event"
    :position="position"
  />
</template>
