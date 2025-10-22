<template>
  <div class="widget-root">
    <router-view />
  </div>
</template>

<style scoped>
html,
body,
#app {
  background: transparent !important;
  min-height: 100vh;
  width: 100vw;
  margin: 0;
  padding: 0;
}

:root {
  --background: transparent !important;
}

.widget-root {
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
}
</style>
