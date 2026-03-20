<script setup lang="ts">
import { computed } from 'vue';
import { useStatus } from '@/composables/useStatus';
import StatusIncidentIndicator from './StatusIncidentIndicator.vue';
import StatusMaintenanceIndicator from './StatusMaintenanceIndicator.vue';
import StatusOutageIndicator from './StatusOutageIndicator.vue';

const { isVisible, incidents, maintenances, downMonitors, maintenanceMonitors } = useStatus();

const ongoingMaintenances = computed(() =>
  maintenances.value.filter((m) => {
    const status = m.status.toLowerCase();
    return status === 'in-progress' || status === 'in_progress' || status === 'under-maintenance';
  }),
);

const hasAffectedServices = computed(
  () => downMonitors.value.length > 0 || maintenanceMonitors.value.length > 0,
);
</script>

<template>
  <Teleport to="body">
    <TransitionGroup
      v-if="isVisible"
      tag="div"
      name="status-indicator"
      class="fixed top-4 right-4 z-[100] flex flex-col items-end gap-4"
      role="region"
      aria-label="System status"
    >
      <StatusIncidentIndicator
        v-for="incident in incidents"
        :key="`incident-${incident.id}`"
        :incident="incident"
      />

      <StatusMaintenanceIndicator
        v-for="maintenance in ongoingMaintenances"
        :key="`maintenance-${maintenance.id}`"
        :maintenance="maintenance"
      />

      <StatusOutageIndicator
        v-if="hasAffectedServices"
        key="outage"
      />
    </TransitionGroup>
  </Teleport>
</template>

<style scoped>
.status-indicator-enter-active,
.status-indicator-leave-active {
  transition:
    opacity 200ms cubic-bezier(0.4, 0, 0.2, 1),
    transform 200ms cubic-bezier(0.4, 0, 0.2, 1);
}

.status-indicator-enter-from {
  opacity: 0;
  transform: translateX(16px);
}

.status-indicator-leave-to {
  opacity: 0;
  transform: translateX(16px);
}

.status-indicator-move {
  transition: transform 250ms cubic-bezier(0.4, 0, 0.2, 1);
}

@media (prefers-reduced-motion: reduce) {
  .status-indicator-enter-active,
  .status-indicator-leave-active,
  .status-indicator-move {
    transition-duration: 0.01ms !important;
  }
}
</style>
