<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { AlertTriangle, ArrowLeft, CheckCircle, Info, MinusCircle, XCircle } from 'lucide-vue-next';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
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
import type { BulkImportResult, BulkExportManifest } from '@/types';

const props = defineProps<{
  results: BulkImportResult[];
  manifest?: BulkExportManifest;
  loading: boolean;
  error: string | null;
}>();

const emit = defineEmits<{
  back: [];
  import: [];
}>();

const { t } = useI18n();

const isMulti = computed(() => props.results.length > 1);

const hasFailures = computed(() => props.results.some((r) => r.failed > 0));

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
    <Alert v-if="manifest">
      <Info />
      <AlertTitle>{{ t('bulk.import.manifest.title') }}</AlertTitle>
      <AlertDescription>
        <div class="grid w-full grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          <span>{{ t('bulk.import.manifest.organization') }}:</span>
          <span class="text-foreground font-medium">{{ manifest.organization.name }}</span>
          <span>{{ t('bulk.import.manifest.exportedAt') }}:</span>
          <span>{{ new Date(manifest.exportedAt).toLocaleString() }}</span>
          <span>{{ t('bulk.import.manifest.version') }}:</span>
          <span>{{ manifest.version }}</span>
          <span>{{ t('bulk.import.manifest.contents') }}:</span>
          <div class="flex flex-wrap gap-1.5">
            <span
              v-for="c in manifest.contents"
              :key="c.filename"
              class="bg-background text-foreground inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium"
            >
              {{ c.filename }}
              <span class="text-muted-foreground">{{ c.rowCount }} {{ t('bulk.import.manifest.rows') }}</span>
            </span>
          </div>
          <template v-if="manifest.mediaCount > 0">
            <span>{{ t('bulk.import.manifest.mediaFiles') }}:</span>
            <span>{{ manifest.mediaCount }}</span>
          </template>
        </div>
      </AlertDescription>
    </Alert>

    <Alert
      v-if="hasFailures"
      variant="destructive"
    >
      <AlertTriangle />
      <AlertDescription>
        {{ t('bulk.import.preview.errorWarning') }}
      </AlertDescription>
    </Alert>

    <Alert
      v-if="error"
      variant="destructive"
    >
      <XCircle />
      <AlertDescription>
        {{ error }}
      </AlertDescription>
    </Alert>

    <Tabs
      v-if="isMulti && results[0]"
      :default-value="results[0].resourceType"
    >
      <ImportSummary
        :results="results"
        variant="preview"
        class="mb-4"
      />
      <TabsList>
        <TabsTrigger
          v-for="result in results"
          :key="result.resourceType"
          :value="result.resourceType"
        >
          {{ resourceTypeLabel(result.resourceType) }}
          <Badge
            v-if="result.failed > 0"
            variant="destructive"
            class="ml-2"
          >
            {{ result.failed }}
          </Badge>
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
        variant="preview"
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
        @click="emit('back')"
      >
        <ArrowLeft class="mr-2 h-4 w-4" />
        {{ t('bulk.import.back') }}
      </Button>
      <Button
        :disabled="hasFailures || loading"
        @click="emit('import')"
      >
        {{ t('bulk.import.importNow') }}
      </Button>
    </div>
  </div>
</template>
