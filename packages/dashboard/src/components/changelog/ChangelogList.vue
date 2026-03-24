<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Card, CardContent } from '@/components/ui/card';
import ChangelogVersionCard from './ChangelogVersionCard.vue';
import type { ChangelogEntry } from '@/types/changelog.types';

defineProps<{
  entries: ChangelogEntry[];
}>();

const { t } = useI18n();
</script>

<template>
  <div v-if="entries.length === 0">
    <Card>
      <CardContent class="py-12 text-center">
        <p class="text-muted-foreground">
          {{ t('dashboard.changelog.noEntries') }}
        </p>
      </CardContent>
    </Card>
  </div>
  <div
    v-else
    class="space-y-4"
  >
    <ChangelogVersionCard
      v-for="(entry, index) in entries"
      :key="`${entry.version}-${index}`"
      :entry="entry"
    />
  </div>
</template>
