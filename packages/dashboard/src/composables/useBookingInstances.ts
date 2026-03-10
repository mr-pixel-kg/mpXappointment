import { computed, ref, type Ref } from 'vue';
import type { OrgBookingInstanceResponseDto } from '@/types';
import { BookingInstanceStatus } from '@/types';
import { bookingRegistryApi } from '@/api/booking-registry.api';

export function useBookingInstances(organizationId: Ref<string | undefined>) {
  const instances = ref<OrgBookingInstanceResponseDto[]>([]);
  const loading = ref(false);

  async function fetchInstances() {
    if (!organizationId.value) return;
    loading.value = true;
    try {
      instances.value = await bookingRegistryApi.findByOrganization(organizationId.value);
    } catch {
      instances.value = [];
    } finally {
      loading.value = false;
    }
  }

  const healthyInstances = computed(() =>
    instances.value.filter((i) => i.status === BookingInstanceStatus.HEALTHY),
  );

  return { instances, healthyInstances, loading, fetchInstances };
}
