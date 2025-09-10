<script setup lang="ts">
import { ref, watch, onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ExternalLink } from "lucide-vue-next";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import CalendarDetails from "@/components/modules/calendar/details/CalendarDetails.vue";
import AvailabilityScheduler from "@/components/modules/calendar/details/AvailabilityScheduler.vue";
import CalendarAppointments from "@/components/modules/calendar/details/CalendarAppointments.vue";
import CalendarFormAssignment from "@/components/modules/calendar/details/CalendarFormAssignment.vue";
import CalendarPluginManager from "@/components/modules/plugins/CalendarPluginManager.vue";
import { Button } from "@/components/ui/button";

const route = useRoute();
const router = useRouter();

const validTabs = [
  "details",
  "schedule",
  "forms",
  "plugins",
  "appointments",
  "automation",
];
const defaultTab = "details";
const activeTab = ref(defaultTab);

function syncTabWithRoute() {
  const tabParam = route.params.tab as string;
  activeTab.value = validTabs.includes(tabParam) ? tabParam : defaultTab;
}

onMounted(() => {
  const tabParam = route.params.tab as string | undefined;
  if (!tabParam || !validTabs.includes(tabParam)) {
    router.replace({
      name: route.name!,
      params: { ...route.params, tab: "details" },
    });
  }
  syncTabWithRoute();
});
watch(() => route.params.tab, syncTabWithRoute);

function onTabChange(newTab: string | number) {
  if (typeof newTab !== "string" || newTab === activeTab.value) return;
  activeTab.value = newTab;

  router.push({
    name: route.name!,
    params: { ...route.params, tab: newTab },
    query: route.query,
  });
}
</script>

<template>
  <div class="w-full h-full max-w-6xl mx-auto">
    <Tabs
      :model-value="activeTab"
      activation-mode="manual"
      @update:model-value="onTabChange"
    >
      <div class="w-full flex flex-row gap-2">
        <TabsList class="w-full">
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="schedule">Schedule</TabsTrigger>
          <TabsTrigger value="forms">Forms</TabsTrigger>
          <TabsTrigger value="plugins">Plugins</TabsTrigger>
          <TabsTrigger value="appointments">Appointments</TabsTrigger>
          <TabsTrigger value="automation">Automation</TabsTrigger>
        </TabsList>
        <router-link
          :to="{
            name: 'CalendarView',
            params: {
              orgSlug: route.params.orgId as string,
              calendarSlug: route.params.calendarId as string,
            },
          }"
        >
          <Button><ExternalLink /></Button>
        </router-link>
      </div>

      <TabsContent class="w-full" value="details">
        <CalendarDetails />
      </TabsContent>
      <TabsContent class="w-full" value="schedule">
        <AvailabilityScheduler />
      </TabsContent>
      <TabsContent class="w-full" value="forms">
        <CalendarFormAssignment />
      </TabsContent>
      <TabsContent class="w-full" value="plugins">
        <CalendarPluginManager
          :calendar-id="route.params.calendarId as string"
        />
      </TabsContent>
      <TabsContent class="w-full" value="appointments">
        <CalendarAppointments />
      </TabsContent>
      <TabsContent class="w-full" value="automation"> Automation </TabsContent>
    </Tabs>
  </div>
</template>
