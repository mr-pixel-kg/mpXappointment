<template>
  <Breadcrumb>
    <BreadcrumbList>
      <template
        v-for="(crumb, index) in breadcrumbs"
        :key="`${crumb.path}-${index}`"
      >
        <BreadcrumbItem
          :class="{ 'hidden md:block': index !== breadcrumbs.length - 1 }"
        >
          <BreadcrumbLink v-if="index !== breadcrumbs.length - 1" as-child>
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

const route = useRoute();

const breadcrumbs = computed(() => {
  const params = route.params;

  return route.matched
    .filter((record) => record.meta && record.meta.breadcrumb)
    .map((record) => {
      let path = record.path;

      Object.entries(params).forEach(([key, value]) => {
        path = path.replace(`:${key}`, value);
      });

      return {
        path,
        breadcrumb: record.meta.breadcrumb,
      };
    });
});
</script>
