<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Plus, RefreshCw, Bug, Trash2 } from 'lucide-vue-next';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { ChangelogEntry, ChangelogCategoryType } from '@/types/changelog.types';

defineProps<{
  entry: ChangelogEntry;
}>();

const { t } = useI18n();

const categoryConfig: Record<
  ChangelogCategoryType,
  { variant: 'success' | 'info' | 'warning' | 'destructive'; icon: typeof Plus }
> = {
  added: { variant: 'success', icon: Plus },
  changed: { variant: 'info', icon: RefreshCw },
  fixed: { variant: 'warning', icon: Bug },
  removed: { variant: 'destructive', icon: Trash2 },
};
</script>

<template>
  <Card>
    <CardHeader>
      <div class="flex items-center gap-3">
        <CardTitle
          v-if="/^\d+\.\d+\.\d+$/.test(entry.version)"
          class="text-lg"
        >
          {{ entry.version }}
        </CardTitle>
        <span
          v-if="entry.date"
          class="text-sm text-muted-foreground"
        >
          {{ entry.date }}
        </span>
        <Badge
          v-if="entry.isUnreleased"
          variant="secondary"
        >
          {{ t('dashboard.changelog.unreleased') }}
        </Badge>
      </div>
    </CardHeader>
    <CardContent class="space-y-4">
      <p
        v-if="entry.categories.length === 0"
        class="text-sm italic text-muted-foreground"
      >
        {{ t('dashboard.changelog.noEntries') }}
      </p>
      <div
        v-for="category in entry.categories"
        :key="category.type"
      >
        <Badge
          :variant="categoryConfig[category.type].variant"
          class="mb-2"
        >
          <component
            :is="categoryConfig[category.type].icon"
            class="size-3"
          />
          {{ t(`dashboard.changelog.${category.type}`) }}
        </Badge>
        <ul class="ml-4 list-disc space-y-1 text-sm text-muted-foreground">
          <li
            v-for="(item, index) in category.items"
            :key="index"
          >
            {{ item }}
          </li>
        </ul>
      </div>
    </CardContent>
  </Card>
</template>
