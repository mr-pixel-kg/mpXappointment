<template>
  <SidebarProvider>
    <Sidebar />
    <div class="ml-[--sidebar-width] w-full">
      <Navbar />
      <main class="flex-1 overflow-auto p-6">
        <router-view />
      </main>
    </div>
    <AcceptInviteModal />
  </SidebarProvider>
</template>

<script setup>
import Sidebar from "@/components/modules/layout/SidebarComponent.vue";
import Navbar from "@/components/modules/layout/NavbarComponent.vue";
import { SidebarProvider } from "@/components/ui/sidebar/index.js";
import AcceptInviteModal from "@/components/modules/memberships/AcceptInviteModal.vue";
</script>
