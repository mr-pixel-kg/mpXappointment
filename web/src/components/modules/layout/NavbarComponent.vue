<template>
  <SidebarInset>
    <header
      class="flex justify-between h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-[[data-collapsible=icon]]/sidebar-wrapper:h-12"
    >
      <div class="flex items-center gap-2 px-4">
        <SidebarTrigger class="-ml-1" />
        <Separator orientation="vertical" class="mr-2 h-4" />
        <BreadcrumbComponent />
      </div>
    </header>
  </SidebarInset>
</template>

<script setup>
import { SidebarInset, SidebarTrigger } from "@/components/ui/sidebar/index.js";
import { Separator } from "@/components/ui/separator";
import BreadcrumbComponent from "@/components/modules/layout/navbar/BreadcrumbComponent.vue";
</script>
