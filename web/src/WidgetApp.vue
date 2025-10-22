<template>
  <div class="widget-root">
    <router-view />
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted } from "vue";

let styleElement: HTMLStyleElement | null = null;

onMounted(() => {
  styleElement = document.createElement("style");
  styleElement.setAttribute("data-widget-styles", "true");
  styleElement.textContent = `
    html,
    body,
    #app {
      background: transparent !important;
      background-color: transparent !important;
      min-height: 100vh;
      width: 100vw;
      margin: 0;
      padding: 0;
    }
  `;
  document.head.appendChild(styleElement);
});

onUnmounted(() => {
  if (styleElement && styleElement.parentNode) {
    styleElement.parentNode.removeChild(styleElement);
  }
});
</script>

<style scoped>
.widget-root {
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
}
</style>
