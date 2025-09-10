<script setup lang="ts">
import { ref, computed, onMounted } from "vue";

import OrganizationService, {
  Organization,
} from "@/services/organization.service.ts";
import { Card, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";

const organizations = ref<Organization[]>([]);
const selectedOrgId = ref<string | null>(null);
const loading = ref(true);
const searchQuery = ref("");

const filteredOrganizations = computed(() => {
  const query = searchQuery.value.toLowerCase();
  return organizations.value.filter((org) =>
    org.name.toLowerCase().includes(query),
  );
});

async function loadOrganizations() {
  loading.value = true;
  try {
    const paginatedOrganizations = await OrganizationService.list();
    organizations.value = paginatedOrganizations.data;
  } finally {
    loading.value = false;
  }
}

function getInitials(name: string) {
  return name.charAt(0).toUpperCase() + (name.charAt(1)?.toUpperCase() || "");
}

function selectOrg(id: string) {
  selectedOrgId.value = id;
}

onMounted(loadOrganizations);
</script>
<template>
  <div class="max-w-4xl m-auto p-6">
    <h2 class="text-4xl font-bold mb-4">Your Organizations</h2>

    <Input
      v-model="searchQuery"
      type="text"
      placeholder="Search organizations..."
      class="w-full"
    />

    <div
      v-if="loading"
      class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 mt-6"
    >
      <Skeleton v-for="n in 9" :key="n" class="h-55" />
    </div>

    <div
      v-else-if="filteredOrganizations.length === 0"
      class="text-center py-4 text-muted-foreground"
    >
      No organizations found.
    </div>

    <div
      v-else
      class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 mt-6"
    >
      <RouterLink
        v-for="org in filteredOrganizations"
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
              <AvatarImage
                :src="org?.profilePicture?.url || ''"
                class="rounded-none"
              />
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
