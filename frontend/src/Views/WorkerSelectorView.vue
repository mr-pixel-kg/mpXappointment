<template>
  <div class="container">
    <header class="header">
      <img class="header-logo" src="@/assets/logo.png" alt="Mr. Pixel KG Logo" />
      <p class="header-text">Mit welchem Mitarbeiter möchten Sie einen Termin?</p>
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
  max-width: 900px;
  margin: 0 auto;
  padding: 20px;
  box-sizing: border-box;
}

.header {
  text-align: center;
  margin-bottom: 40px;
  padding: 20px 0;
  border-bottom: 1px solid #ddd;
}

.header-logo {
  width: 150px;
  height: auto;
  margin-bottom: 15px;
}

.header-text {
  font-size: 1.125rem;
  color: #333;
  margin: 0;
  font-weight: 300;
  line-height: 1.4;
  max-width: 80%;
  margin-left: auto;
  margin-right: auto;
}
</style>
