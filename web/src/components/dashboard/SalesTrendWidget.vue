<script setup>
import { ref, onMounted } from "vue";
import Chart from "primevue/chart";
import Card from "primevue/card"
const chartData = ref(null);
const chartOptions = ref(null);

function setChartData() {
  return {
    labels: ["Q1", "Q2", "Q3", "Q4"],
    datasets: [
      {
        type: "bar",
        label: "Appointments",
        data: [4000, 10000, 15000, 4000],
        backgroundColor: "#4361ee",
        barThickness: 32,
      },
      {
        type: "bar",
        label: "Advertising",
        data: [2100, 8400, 2400, 7500],
        backgroundColor: "#3a0ca3",
        barThickness: 32,
      },
      {
        type: "bar",
        label: "Affiliate",
        data: [4100, 5200, 3400, 7400],
        backgroundColor: "#7209b7",
        borderRadius: {
          topLeft: 8,
          topRight: 8,
        },
        barThickness: 32,
      },
    ],
  };
}

function setChartOptions() {
  return {
    maintainAspectRatio: false,
    responsive: true,
    plugins: {
      tooltip: {
        backgroundColor: "rgba(0, 0, 0, 0.7)",
        titleColor: "#ffffff",
        bodyColor: "#ffffff",
        borderColor: "rgba(0, 0, 0, 0.1)",
        borderWidth: 1,
      },
      legend: {
        position: "top",
        labels: {
          color: "#495057",
          font: {
            weight: "500",
          },
        },
      },
    },
    scales: {
      x: {
        stacked: true,
        grid: {
          color: "transparent",
          borderColor: "#e9ecef",
        },
        ticks: {
          color: "#6c757d",
        },
      },
      y: {
        stacked: true,
        grid: {
          color: "#f8f9fa",
          borderColor: "#e9ecef",
          drawTicks: false,
        },
        ticks: {
          color: "#6c757d",
        },
      },
    },
  };
}

onMounted(() => {
  chartData.value = setChartData();
  chartOptions.value = setChartOptions();
});
</script>

<template>
  <Card>
    <template #title>
      <div class="flex items-center justify-between">
        <span class="font-medium text-lg text-gray-800">Stats</span>
        <div class="text-sm text-gray-500">2023</div>
      </div>
    </template>

    <template #content>
      <Chart type="bar" :data="chartData" :options="chartOptions" class="h-80" />
    </template>
  </Card>
</template>