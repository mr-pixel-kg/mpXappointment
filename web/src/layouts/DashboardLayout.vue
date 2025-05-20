<template>
  <SidebarProvider>
    <Sidebar />
    <div class="ml-[--sidebar-width] w-full">
      <Navbar />
      <main class="flex-1 overflow-auto p-6">
        <router-view />
      </main>
    </div>
  </SidebarProvider>
</template>

<script setup>
import Sidebar from "@/components/modules/layout/Sidebar.vue";
import Navbar from "@/components/modules/layout/Navbar.vue";
import { SidebarProvider } from "@/components/ui/sidebar/index.js";
</script>
