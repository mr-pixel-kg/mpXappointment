<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, RouterLink, RouterView } from 'vue-router';
import { useI18n } from 'vue-i18n';
import AppSidebar from '@/components/AppSidebar.vue';
import StatusIndicator from '@/components/status/StatusIndicator.vue';
import { useAdminBreadcrumbStore } from '@/stores/adminBreadcrumb.store';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Separator } from '@/components/ui/separator';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';

const route = useRoute();
const { t } = useI18n();
const adminBreadcrumbStore = useAdminBreadcrumbStore();

interface BreadcrumbItemType {
  label: string;
  path: string;
}

const breadcrumbs = computed(() => {
  const crumbs: BreadcrumbItemType[] = [];

  route.matched.forEach((matchedRoute) => {
    const meta = matchedRoute.meta.breadcrumb as
      | { labelKey?: string; paramKey?: string }
      | undefined;

    if (!meta) return;

    let path = matchedRoute.path;
    Object.entries(route.params).forEach(([key, value]) => {
      path = path.replace(`:${key}`, value as string);
    });

    let label: string;
    if (meta.paramKey) {
      const paramValue = route.params[meta.paramKey] as string;
      label = adminBreadcrumbStore.getLabel(paramValue) || paramValue;
    } else if (meta.labelKey) {
      label = t(meta.labelKey);
    } else {
      return;
    }

    crumbs.push({ label, path });
  });

  return crumbs;
});
</script>

<template>
  <SidebarProvider
    :style="{
      '--sidebar-width': '16rem',
    }"
  >
    <AppSidebar />
    <SidebarInset>
      <header
        class="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12"
      >
        <div class="flex flex-1 items-center gap-2 px-4">
          <SidebarTrigger class="-ml-1" />
          <Separator
            orientation="vertical"
            class="mr-2 data-[orientation=vertical]:h-4"
          />
          <Breadcrumb class="flex-1">
            <BreadcrumbList>
              <BreadcrumbItem
                v-for="(crumb, index) in breadcrumbs"
                :key="crumb.path"
              >
                <BreadcrumbLink
                  v-if="index < breadcrumbs.length - 1"
                  as-child
                >
                  <RouterLink :to="crumb.path">
                    {{ crumb.label }}
                  </RouterLink>
                </BreadcrumbLink>
                <BreadcrumbPage v-else>
                  {{ crumb.label }}
                </BreadcrumbPage>
                <BreadcrumbSeparator v-if="index < breadcrumbs.length - 1" />
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>
      </header>
      <div class="flex flex-1 flex-col overflow-hidden px-4 py-6">
        <div class="mx-auto w-full max-w-7xl">
          <RouterView />
        </div>
      </div>
    </SidebarInset>
  </SidebarProvider>
  <StatusIndicator />
</template>
