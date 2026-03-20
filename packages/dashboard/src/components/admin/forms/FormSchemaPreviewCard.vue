<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { Code, ChevronDown, ChevronUp } from 'lucide-vue-next';
import { formsApi } from '@/api/forms.api';
import { getApiErrorMessage } from '@/utils/error';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';

const props = defineProps<{
  organizationId: string;
  formId: string;
}>();

const { t } = useI18n();

const schema = ref<Record<string, unknown> | null>(null);
const isLoading = ref(false);
const isExpanded = ref(false);

async function fetchSchema() {
  isLoading.value = true;
  try {
    const response = await formsApi.getSchema(props.organizationId, props.formId);
    schema.value = response.schema;
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('errors.generic')));
  } finally {
    isLoading.value = false;
  }
}

function formatJson(obj: unknown): string {
  return JSON.stringify(obj, null, 2);
}

function toggleExpand() {
  isExpanded.value = !isExpanded.value;
}

onMounted(fetchSchema);
</script>

<template>
  <Card>
    <CardHeader class="flex flex-row items-start justify-between">
      <div class="flex items-center gap-2">
        <Code class="text-muted-foreground h-5 w-5" />
        <div>
          <CardTitle>{{ t('admin.forms.schema.title') }}</CardTitle>
          <CardDescription>{{ t('admin.forms.schema.description') }}</CardDescription>
        </div>
      </div>
      <Button
        v-if="schema"
        variant="outline"
        size="sm"
        @click="toggleExpand"
      >
        <component
          :is="isExpanded ? ChevronUp : ChevronDown"
          class="mr-2 h-4 w-4"
        />
        {{ isExpanded ? t('admin.forms.schema.collapse') : t('admin.forms.schema.expand') }}
      </Button>
    </CardHeader>
    <CardContent>
      <div
        v-if="isLoading"
        class="space-y-3"
      >
        <Skeleton class="h-24 w-full" />
      </div>

      <div
        v-else-if="!schema"
        class="text-muted-foreground py-8 text-center"
      >
        {{ t('admin.forms.schema.noSchema') }}
      </div>

      <template v-else>
        <ScrollArea :class="isExpanded ? 'h-96' : 'h-48'">
          <pre
            class="bg-muted overflow-x-auto rounded-md p-4 text-sm"
          ><code>{{ formatJson(schema) }}</code></pre>
        </ScrollArea>
      </template>
    </CardContent>
  </Card>
</template>
