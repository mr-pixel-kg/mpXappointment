<script setup lang="ts">
import { useGroupBookingTitle, type PublicGroupInfoDto } from '#imports';

const props = defineProps<{
  group: PublicGroupInfoDto;
}>();

const title = useGroupBookingTitle(() => props.group);
</script>

<template>
  <header class="mb-6 text-center">
    <AvatarGroup
      v-if="group.showAvatars && group.members.length > 0"
      :members="group.members"
      class="mb-3 justify-center"
      avatar-class="size-14"
    />
    <h1 class="text-2xl font-bold">{{ title }}</h1>
    <p v-if="group.description" class="text-muted-foreground mt-1">
      {{ group.description }}
    </p>
  </header>
</template>
