<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Users } from 'lucide-vue-next';
import GroupBookingLinkCard from './GroupBookingLinkCard.vue';
import type { GroupBookingLinkResponseDto } from '@/types';

const { t } = useI18n();

defineProps<{
  links: GroupBookingLinkResponseDto[];
  deletingId?: string | null;
}>();

const emit = defineEmits<{
  copy: [link: GroupBookingLinkResponseDto];
  edit: [link: GroupBookingLinkResponseDto];
  delete: [link: GroupBookingLinkResponseDto];
}>();
</script>

<template>
  <section
    v-if="links.length > 0"
    class="space-y-3"
  >
    <div class="flex items-center gap-2">
      <Users class="text-muted-foreground h-4 w-4" />
      <h2 class="text-sm font-semibold">
        {{ t('groupBookingLinks.section.title') }}
      </h2>
      <span class="text-muted-foreground text-sm">({{ links.length }})</span>
    </div>
    <div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      <GroupBookingLinkCard
        v-for="link in links"
        :key="link.id"
        :link="link"
        :is-deleting="deletingId === link.id"
        @copy="emit('copy', link)"
        @edit="emit('edit', link)"
        @delete="emit('delete', link)"
      />
    </div>
  </section>
</template>
