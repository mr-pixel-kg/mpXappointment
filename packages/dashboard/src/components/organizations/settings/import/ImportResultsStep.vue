<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { CheckCircle, Download, MinusCircle, RefreshCw, XCircle } from 'lucide-vue-next';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import ImportSummary from './ImportSummary.vue';
import type { BulkImportResult } from '@/types';

const props = defineProps<{
  results: BulkImportResult[];
}>();

const emit = defineEmits<{
  reset: [];
  'download-report': [];
}>();

const { t } = useI18n();

const isMulti = computed(() => props.results.length > 1);

const resourceTypeLabel = (type: string) =>
  t(`bulk.import.resourceTypes.${type === 'calendar-forms' ? 'calendarForms' : type}`);

const statusConfig: Record<
  string,
  { variant: 'default' | 'secondary' | 'outline' | 'destructive'; icon: typeof CheckCircle }
> = {
  created: { variant: 'default', icon: CheckCircle },
  updated: { variant: 'secondary', icon: CheckCircle },
  skipped: { variant: 'outline', icon: MinusCircle },
  failed: { variant: 'destructive', icon: XCircle },
};
</script>

<template>
  <div class="space-y-6">
    <Tabs
      v-if="isMulti && results[0]"
      :default-value="results[0].resourceType"
    >
      <ImportSummary
        :results="results"
        variant="results"
        class="mb-4"
      />
      <TabsList>
        <TabsTrigger
          v-for="result in results"
          :key="result.resourceType"
          :value="result.resourceType"
        >
          {{ resourceTypeLabel(result.resourceType) }}
        </TabsTrigger>
      </TabsList>
      <TabsContent
        v-for="result in results"
        :key="result.resourceType"
        :value="result.resourceType"
      >
        <div class="mt-4 rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead class="w-16">
                  {{ t('bulk.import.preview.row') }}
                </TableHead>
                <TableHead>{{ t('bulk.import.preview.identifier') }}</TableHead>
                <TableHead class="w-28">
                  {{ t('bulk.import.preview.status') }}
                </TableHead>
                <TableHead>{{ t('bulk.import.preview.message') }}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow
                v-for="row in result.results"
                :key="row.row"
              >
                <TableCell class="font-mono text-sm">
                  {{ row.row }}
                </TableCell>
                <TableCell>{{ row.identifier || '-' }}</TableCell>
                <TableCell>
                  <Badge :variant="statusConfig[row.status]?.variant ?? 'outline'">
                    {{ row.status }}
                  </Badge>
                </TableCell>
                <TableCell class="text-muted-foreground text-sm">
                  {{ row.reason || '' }}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </TabsContent>
    </Tabs>

    <div
      v-else
      class="overflow-hidden rounded-md border"
    >
      <ImportSummary
        :results="results"
        variant="results"
        class="bg-muted/30 border-b px-4 py-3"
      />
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead class="w-16">
              {{ t('bulk.import.preview.row') }}
            </TableHead>
            <TableHead>{{ t('bulk.import.preview.identifier') }}</TableHead>
            <TableHead class="w-28">
              {{ t('bulk.import.preview.status') }}
            </TableHead>
            <TableHead>{{ t('bulk.import.preview.message') }}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow
            v-for="row in results[0]?.results"
            :key="row.row"
          >
            <TableCell class="font-mono text-sm">
              {{ row.row }}
            </TableCell>
            <TableCell>{{ row.identifier || '-' }}</TableCell>
            <TableCell>
              <Badge :variant="statusConfig[row.status]?.variant ?? 'outline'">
                {{ row.status }}
              </Badge>
            </TableCell>
            <TableCell class="text-muted-foreground text-sm">
              {{ row.reason || '' }}
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>

    <Separator />

    <div class="flex justify-between">
      <Button
        variant="outline"
        @click="emit('download-report')"
      >
        <Download class="mr-2 h-4 w-4" />
        {{ t('bulk.import.results.downloadReport') }}
      </Button>
      <Button @click="emit('reset')">
        <RefreshCw class="mr-2 h-4 w-4" />
        {{ t('bulk.import.results.importAnother') }}
      </Button>
    </div>
  </div>
</template>
