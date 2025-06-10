<script setup lang="ts">
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import CalendarDetails from "@/components/modules/calendar/details/CalendarDetails.vue";
import AvailabilityScheduler from "@/components/modules/calendar/details/AvailabilityScheduler.vue";
</script>

<template>
  <div class="w-full h-full max-w-6xl mx-auto">
    <Tabs default-value="details">
      <TabsList class="w-full">
        <TabsTrigger value="details"> Details </TabsTrigger>
        <TabsTrigger value="schedule"> Schedule </TabsTrigger>
        <TabsTrigger value="automation"> Automation </TabsTrigger>
      </TabsList>
      <TabsContent class="w-full" value="details">
        <CalendarDetails />
      </TabsContent>
      <TabsContent class="w-full" value="schedule">
        <AvailabilityScheduler />
      </TabsContent>
      <TabsContent class="w-full" value="automation"> Automation </TabsContent>
    </Tabs>
  </div>
</template>
