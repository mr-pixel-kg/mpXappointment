<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { AlertTriangle, ArrowLeft, CheckCircle, Info, MinusCircle, XCircle } from 'lucide-vue-next';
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

const aggregate = computed(() => ({
  total: props.results.reduce((sum, r) => sum + r.total, 0),
  created: props.results.reduce((sum, r) => sum + r.created, 0),
  updated: props.results.reduce((sum, r) => sum + r.updated, 0),
  skipped: props.results.reduce((sum, r) => sum + r.skipped, 0),
  failed: props.results.reduce((sum, r) => sum + r.failed, 0),
}));

const hasFailures = computed(() => aggregate.value.failed > 0);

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
    <div
      v-if="manifest"
      class="bg-muted/30 flex items-start gap-3 rounded-lg border p-4"
    >
      <Info class="text-muted-foreground mt-0.5 h-5 w-5 shrink-0" />
      <div class="grid gap-1 text-sm">
        <p class="font-medium">
          {{ t('bulk.import.manifest.title') }}
        </p>
        <div class="text-muted-foreground grid grid-cols-[auto_1fr] gap-x-4 gap-y-0.5">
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
      </div>
    </div>

    <div class="grid grid-cols-2 gap-4 sm:grid-cols-4">
      <div class="rounded-lg border bg-green-50 p-4 text-center dark:bg-green-950/20">
        <p class="text-2xl font-bold text-green-600">
          {{ aggregate.created }}
        </p>
        <p class="text-sm font-medium text-green-700 dark:text-green-400">
          {{ t('bulk.import.preview.toCreate') }}
        </p>
      </div>
      <div class="rounded-lg border bg-blue-50 p-4 text-center dark:bg-blue-950/20">
        <p class="text-2xl font-bold text-blue-600">
          {{ aggregate.updated }}
        </p>
        <p class="text-sm font-medium text-blue-700 dark:text-blue-400">
          {{ t('bulk.import.preview.toUpdate') }}
        </p>
      </div>
      <div class="rounded-lg border p-4 text-center">
        <p class="text-muted-foreground text-2xl font-bold">
          {{ aggregate.skipped }}
        </p>
        <p class="text-muted-foreground text-sm font-medium">
          {{ t('bulk.import.preview.toSkip') }}
        </p>
      </div>
      <div class="rounded-lg border bg-red-50 p-4 text-center dark:bg-red-950/20">
        <p class="text-destructive text-2xl font-bold">
          {{ aggregate.failed }}
        </p>
        <p class="text-sm font-medium text-red-700 dark:text-red-400">
          {{ t('bulk.import.preview.errors') }}
        </p>
      </div>
    </div>

    <div
      v-if="hasFailures"
      class="border-destructive/50 bg-destructive/5 flex items-center gap-3 rounded-lg border p-4"
    >
      <AlertTriangle class="text-destructive h-5 w-5 shrink-0" />
      <p class="text-destructive text-sm">
        {{ t('bulk.import.preview.errorWarning') }}
      </p>
    </div>

    <div
      v-if="error"
      class="border-destructive/50 bg-destructive/5 flex items-center gap-3 rounded-lg border p-4"
    >
      <XCircle class="text-destructive h-5 w-5 shrink-0" />
      <p class="text-destructive text-sm">
        {{ error }}
      </p>
    </div>

    <Separator />

    <Tabs
      v-if="isMulti && results[0]"
      :default-value="results[0].resourceType"
    >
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
      class="rounded-md border"
    >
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
