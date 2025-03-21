<script setup>
import Card from 'primevue/card';

const stats = [
  {
    title: "Total Orders",
    icon: "pi-shopping-cart",
    value: "1,234",
    subtitle: "Last 7 days",
  },
  {
    title: "Active Users",
    icon: "pi-users",
    value: "2,573",
    subtitle: "Last 7 days",
  },
  {
    title: "Revenue",
    icon: "pi-dollar",
    value: "$45,200",
    subtitle: "Last 7 days",
  },
  {
    title: "Success Rate",
    icon: "pi-chart-line",
    value: "95%",
    subtitle: "Last 7 days",
  },
];
</script>

<template>
  <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
    <Card
        v-for="(stat, index) in stats"
        :key="index"
    >

      <template #title>

      <div class="flex items-start justify-between">
        <span class="text-xl font-light leading-tight">{{ stat.title }}</span>
        <span
            class="shrink-0 bg-primary-100 text-primary rounded-lg w-8 h-8 flex items-center justify-center border border-primary-200"
        >
                    <i :class="['pi', stat.icon, 'text-xl!', 'leading-none!']"></i>
                </span>
      </div>
      </template>
      <template #content>
      <div class="flex flex-col gap-1 w-full">
        <div class="text-3xl font-medium leading-tight">{{ stat.value }}</div>
        <div class="text-surface-600 text-sm leading-tight">{{ stat.subtitle }}</div>
      </div>
        </template>
    </Card>
  </div>
</template>

