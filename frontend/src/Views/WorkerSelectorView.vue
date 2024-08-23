<template>
  <div class="container">
    <header class="header">
      <h1>Worker Selector</h1>
      <p>Select a worker from the list below</p>
    </header>
    <WorkerSelectorGrid />
  </div>
</template>

<script>
import WorkerSelectorGrid from "@/components/WorkerSelectorGrid.vue";

export default {
  name: 'WorkerSelectorView',

  components: {
    WorkerSelectorGrid
  }
}
</script>

<style scoped>
.container {
  width: 100%;
  max-width: 1000px;
  margin: 0 auto;
  padding: 20px;
}

.header {
  text-align: center;
  margin-bottom: 20px;
}

.header h1 {
  font-size: 2rem;
  color: #333;
  margin: 0;
}

.header p {
  font-size: 1rem;
  color: #666;
}
</style>
