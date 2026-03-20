<script setup lang="ts">
import { ref } from 'vue';
import { Badge } from '@/components/ui/badge';
import { useI18n } from 'vue-i18n';

const isExpanded = ref(false);
const truncateLength = 40;

const props = defineProps<{
  value: unknown;
  depth?: number;
}>();
const { t } = useI18n();
const maxDepth = 5;

function isObject(val: unknown): val is Record<string, unknown> {
  return val !== null && typeof val === 'object' && !Array.isArray(val);
}

function isArray(val: unknown): val is unknown[] {
  return Array.isArray(val);
}

function isImageUrl(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const isUrl =
    value.startsWith('http://') || value.startsWith('https://') || value.startsWith('/');
  const hasImageExtension = /\.(jpg|jpeg|png|gif|webp|svg)(\?.*)?$/i.test(value);
  return isUrl && hasImageExtension;
}

function isDateString(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(value);
}

function formatDate(value: string): string {
  return new Date(value).toLocaleString();
}

function formatPrimitive(val: unknown): string {
  if (val === null || val === undefined) return '-';
  if (typeof val === 'string' && val === '') return '-';
  return String(val);
}

function isEmpty(val: unknown): boolean {
  if (val === null || val === undefined) return true;
  if (typeof val === 'string' && val === '') return true;
  if (isObject(val) && Object.keys(val).length === 0) return true;
  return isArray(val) && val.length === 0;
}

const currentDepth = props.depth ?? 0;

function shouldTruncate(val: unknown): boolean {
  if (typeof val !== 'string') return false;
  if (isDateString(val)) return false;
  if (isImageUrl(val)) return false;
  return val.length > truncateLength;
}

function truncate(val: string): string {
  return val.slice(0, truncateLength) + '...';
}
</script>

<template>
  <span
    v-if="isEmpty(value)"
    class="text-muted-foreground"
  >-</span>

  <img
    v-else-if="isImageUrl(value)"
    :src="value as string"
    class="h-12 w-12 rounded object-cover"
    alt="Value"
  >

  <div
    v-else-if="isObject(value)"
    class="space-y-1 text-sm"
  >
    <template v-if="currentDepth < maxDepth">
      <div
        v-for="(v, k) in value"
        :key="String(k)"
        class="flex items-start gap-2"
        :class="{ 'border-muted ml-2 border-l pl-2': currentDepth > 0 }"
      >
        <span class="text-muted-foreground shrink-0 font-medium">{{ k }}:</span>
        <AuditValueDisplay
          :value="v"
          :depth="currentDepth + 1"
        />
      </div>
    </template>
    <pre
      v-else
      class="text-muted-foreground font-mono text-xs"
    >{{
      JSON.stringify(value, null, 2)
    }}</pre>
  </div>

  <div
    v-else-if="isArray(value)"
    class="space-y-1 text-sm"
  >
    <template v-if="currentDepth < maxDepth">
      <div
        v-for="(v, i) in value"
        :key="i"
        class="flex items-start gap-2"
        :class="{ 'border-muted ml-2 border-l pl-2': currentDepth > 0 }"
      >
        <span class="text-muted-foreground shrink-0">[{{ i }}]:</span>
        <AuditValueDisplay
          :value="v"
          :depth="currentDepth + 1"
        />
      </div>
    </template>
    <pre
      v-else
      class="text-muted-foreground font-mono text-xs"
    >{{
      JSON.stringify(value, null, 2)
    }}</pre>
  </div>

  <span
    v-else-if="isDateString(value)"
    class="font-mono text-sm"
  >
    {{ formatDate(value as string) }}
  </span>

  <Badge
    v-else-if="typeof value === 'boolean'"
    :variant="value ? 'default' : 'secondary'"
  >
    {{ value }}
  </Badge>

  <template v-else-if="shouldTruncate(value)">
    <span
      v-if="!isExpanded"
      class="inline-flex items-baseline gap-1"
    >
      <span class="font-mono text-sm">{{ truncate(value as string) }}</span>
      <button
        class="text-muted-foreground hover:text-foreground text-xs underline"
        @click="isExpanded = true"
      >
        {{ t('admin.audit.changes.more') }}
      </button>
    </span>
    <span
      v-else
      class="inline-flex items-baseline gap-1"
    >
      <span class="font-mono text-sm break-all">{{ value }}</span>
      <button
        class="text-muted-foreground hover:text-foreground text-xs underline"
        @click="isExpanded = false"
      >
        {{ t('admin.audit.changes.less') }}
      </button>
    </span>
  </template>

  <span
    v-else
    class="font-mono text-sm break-all"
  >{{ formatPrimitive(value) }}</span>
</template>
