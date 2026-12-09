<script setup lang="ts">
import type { HTMLAttributes } from 'vue';
import { computed } from 'vue';
import { cn } from '../../../utils/cn';
import Avatar from './Avatar.vue';
import AvatarFallback from './AvatarFallback.vue';
import AvatarImage from './AvatarImage.vue';

interface AvatarGroupMember {
  name: string;
  avatarUrl?: string | null;
  color?: string | null;
  isHost?: boolean;
}

const props = withDefaults(
  defineProps<{
    members: AvatarGroupMember[];
    max?: number;
    class?: HTMLAttributes['class'];
    avatarClass?: HTMLAttributes['class'];
  }>(),
  { max: 5 },
);

const ordered = computed(() => [
  ...props.members.filter((member) => member.isHost),
  ...props.members.filter((member) => !member.isHost),
]);

const visible = computed(() => ordered.value.slice(0, Math.max(props.max, 0)));
const hidden = computed(() => ordered.value.slice(visible.value.length));

function initials(name: string): string {
  return name.slice(0, 2).toUpperCase();
}
</script>

<template>
  <div data-slot="avatar-group" :class="cn('flex items-center -space-x-2', props.class)">
    <Avatar
      v-for="(member, index) in visible"
      :key="`${index}-${member.name}`"
      :title="member.name"
      :class="cn('ring-background ring-2', avatarClass)"
    >
      <AvatarImage v-if="member.avatarUrl" :src="member.avatarUrl" :alt="member.name" />
      <AvatarFallback
        :class="member.color ? 'text-white' : undefined"
        :style="member.color ? { backgroundColor: member.color } : undefined"
      >
        {{ initials(member.name) }}
      </AvatarFallback>
    </Avatar>
    <Avatar
      v-if="hidden.length > 0"
      :title="hidden.map((member) => member.name).join(', ')"
      :class="cn('ring-background ring-2', avatarClass)"
    >
      <AvatarFallback class="text-muted-foreground font-medium">
        +{{ hidden.length }}
      </AvatarFallback>
    </Avatar>
  </div>
</template>
