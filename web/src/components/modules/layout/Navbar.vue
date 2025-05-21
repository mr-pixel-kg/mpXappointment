<template>
  <SidebarInset>
    <header
      class="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-[[data-collapsible=icon]]/sidebar-wrapper:h-12"
    >
      <div class="flex items-center gap-2 px-4">
        <SidebarTrigger class="-ml-1" />
        <Separator orientation="vertical" class="mr-2 h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <template v-for="(crumb, index) in breadcrumbs" :key="crumb.path">
              <BreadcrumbItem
                :class="{ 'hidden md:block': index !== breadcrumbs.length - 1 }"
              >
                <BreadcrumbLink
                  v-if="index !== breadcrumbs.length - 1"
                  as-child
                >
                  <router-link :to="crumb.path">
                    {{ crumb.breadcrumb }}
                  </router-link>
                </BreadcrumbLink>
                <BreadcrumbPage v-else>
                  {{ crumb.breadcrumb }}
                </BreadcrumbPage>
              </BreadcrumbItem>

              <BreadcrumbSeparator
                v-if="index !== breadcrumbs.length - 1"
                class="hidden md:block"
              />
            </template>
          </BreadcrumbList>
        </Breadcrumb>
      </div>
    </header>
  </SidebarInset>
</template>

<script setup>
import { computed } from "vue";
import { useRoute } from "vue-router";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { SidebarInset, SidebarTrigger } from "@/components/ui/sidebar/index.js";
import { Separator } from "@/components/ui/separator";

const route = useRoute();
const breadcrumbs = computed(() => {
  const params = route.params;

  return route.matched
    .filter((record) => record.name)
    .map((record) => {
      let path = record.path;

      Object.entries(params).forEach(([key, value]) => {
        path = path.replace(`:${key}`, value);
      });

      return {
        path,
        breadcrumb: record.name,
        name: record.name,
      };
    });
});
</script>
