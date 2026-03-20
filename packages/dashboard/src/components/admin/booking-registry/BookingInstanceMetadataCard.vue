<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Braces } from 'lucide-vue-next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

defineProps<{
  metadata: Record<string, unknown> | null;
}>();

const { t } = useI18n();
</script>

<template>
  <Card v-if="metadata">
    <CardHeader class="flex flex-row items-start justify-between">
      <div class="flex items-center gap-2">
        <Braces class="text-muted-foreground h-5 w-5" />
        <div>
          <CardTitle>{{ t('admin.bookingRegistry.fields.metadata') }}</CardTitle>
          <CardDescription>
            {{
              t('admin.bookingRegistry.fields.metadataDescription')
            }}
          </CardDescription>
        </div>
      </div>
    </CardHeader>
    <CardContent>
      <pre class="bg-muted overflow-auto rounded-md p-4 text-sm">{{
        JSON.stringify(metadata, null, 2)
      }}</pre>
    </CardContent>
  </Card>
</template>
