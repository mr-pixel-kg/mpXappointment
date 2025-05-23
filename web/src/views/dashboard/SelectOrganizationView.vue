<script setup lang="ts">
import { ref, onMounted } from "vue";

import { OrganizationService } from "@/services";
import { Card, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

const organizations = ref<OrganizationService.Organization[]>([]);
const selectedOrgId = ref<string | null>(null);
const loading = ref(true);

async function loadOrganizations() {
  loading.value = true;
  try {
    organizations.value = await OrganizationService.getUserOrganizations();
  } finally {
    loading.value = false;
  }
}

function getInitials(name: string) {
  return name.charAt(0).toUpperCase() + name.charAt(1).toUpperCase();
}
function selectOrg(id: string) {
  selectedOrgId.value = id;
}

onMounted(loadOrganizations);
</script>
<template>
  <div class="max-w-4xl m-auto mt-20 p-6">
    <h2 class="text-2xl font-semibold mb-4">Select an Organization</h2>
    <div
      v-if="loading"
      class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 mt-4"
    >
      <Skeleton class="h-55" />
      <Skeleton class="h-55" />
      <Skeleton class="h-55" />
      <Skeleton class="h-55" />
      <Skeleton class="h-55" />
      <Skeleton class="h-55" />
      <Skeleton class="h-55" />
      <Skeleton class="h-55" />
      <Skeleton class="h-55" />
    </div>
    <div
      v-else-if="organizations.length === 0"
      class="text-center py-4 text-muted-foreground"
    >
      No organizations found.
    </div>

    <div
      v-else
      class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 mt-4"
    >
      <RouterLink
        v-for="org in organizations"
        :key="org.id"
        :to="`/dashboard/organization/${org.id}`"
        tabindex="0"
        role="link"
        :aria-current="selectedOrgId === org.id ? 'page' : undefined"
        @click="selectOrg(org.id)"
      >
        <Card
          class="relative h-55 p-7 flex flex-col items-center justify-center text-center overflow-hidden"
        >
          <Badge variant="outline" class="absolute bg-card z-1 top-2 left-2">
            {{ org.plan }}
          </Badge>
          <div
            class="w-full h-[35%] absolute top-0 left-0 z-0"
            :style="{ backgroundColor: org.color }"
          ></div>

          <div class="z-10 flex flex-col items-center justify-center">
            <Avatar class="size-26 border-1 rounded-lg">
              <AvatarImage :src="org?.pfp?.url || ''" class="rounded-none" />
              <AvatarFallback class="text-3xl rounded-none">
                {{ getInitials(org.name) }}
              </AvatarFallback>
            </Avatar>

            <CardTitle class="text-xl w-full mt-5">
              {{ org.name }}
            </CardTitle>
          </div>
        </Card>
      </RouterLink>
    </div>
  </div>
</template>
