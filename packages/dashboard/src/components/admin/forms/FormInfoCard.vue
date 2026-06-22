<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import { Pencil, ExternalLink, FileText } from 'lucide-vue-next';
import type { FormResponseDto } from '@/types';
import { formatRelativeTime } from '@/utils/formatRelativeTime';
import { getContrastColor } from '@/utils/color';
import { buildReturnState } from '@/composables/useReturnNavigation';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

const props = defineProps<{
  form: FormResponseDto;
  organizationId: string;
  organizationName: string;
}>();

const emit = defineEmits<{
  openEdit: [];
}>();

const { t } = useI18n();
const route = useRoute();
const router = useRouter();

function navigateToOrganization() {
  router.push({
    name: 'admin-organization-detail',
    params: { organizationId: props.organizationId },
    state: buildReturnState(route),
  });
}
</script>

<template>
  <Card>
    <CardHeader class="flex flex-row items-start justify-between">
      <div class="flex items-center gap-2">
        <FileText class="text-muted-foreground h-5 w-5" />
        <div>
          <CardTitle>{{ t('admin.forms.info.title') }}</CardTitle>
          <CardDescription>{{ t('admin.forms.info.description') }}</CardDescription>
        </div>
      </div>
      <Button
        variant="outline"
        size="sm"
        @click="emit('openEdit')"
      >
        <Pencil class="mr-2 h-4 w-4" />
        {{ t('common.actions.edit') }}
      </Button>
    </CardHeader>
    <CardContent class="space-y-4">
      <div class="flex items-center gap-4">
        <Avatar class="h-16 w-16">
          <AvatarImage :src="form.faviconUrl ?? ''" />
          <AvatarFallback
            class="text-lg"
            :style="form.color ? { backgroundColor: form.color, color: 'white' } : {}"
          >
            {{ form.name.slice(0, 2).toUpperCase() }}
          </AvatarFallback>
        </Avatar>
        <div>
          <h3 class="text-lg font-semibold">
            {{ form.name }}
          </h3>
          <p
            v-if="form.description"
            class="text-muted-foreground text-sm"
          >
            {{ form.description }}
          </p>
        </div>
      </div>

      <Separator />

      <div class="grid gap-3">
        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{
            t('admin.forms.info.organization')
          }}</span>
          <Button
            variant="link"
            class="h-auto p-0"
            @click="navigateToOrganization"
          >
            {{ organizationName }}
            <ExternalLink class="ml-1 h-3 w-3" />
          </Button>
        </div>

        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{ t('admin.forms.info.slug') }}</span>
          <code class="font-mono text-sm font-medium">{{ form.slug }}</code>
        </div>

        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{ t('admin.forms.info.visibility') }}</span>
          <Badge variant="outline">
            {{ t(`forms.visibility.${form.visibility}`) }}
          </Badge>
        </div>

        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{ t('admin.forms.info.status') }}</span>
          <Badge
            :variant="form.isActive ? 'secondary' : 'outline'"
            :class="
              form.isActive
                ? 'border-green-500/50 bg-green-500/10 text-green-600'
                : 'text-muted-foreground'
            "
          >
            {{ form.isActive ? t('admin.common.active') : t('admin.common.inactive') }}
          </Badge>
        </div>

        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{ t('admin.forms.info.tags') }}</span>
          <div
            v-if="form.tags?.length"
            class="flex flex-wrap justify-end gap-1"
          >
            <Badge
              v-for="tag in form.tags"
              :key="tag.id"
              class="shrink-0 px-1.5 py-0 text-[10px]"
              :style="{
                backgroundColor: tag.color || '#6b7280',
                color: getContrastColor(tag.color),
                borderColor: tag.color || '#6b7280',
              }"
            >
              {{ tag.name }}
            </Badge>
          </div>
          <span
            v-else
            class="text-muted-foreground text-sm"
          >
            {{ t('admin.forms.info.noTags') }}
          </span>
        </div>

        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{ t('admin.labels.created') }}</span>
          <span class="text-sm font-medium">{{ formatRelativeTime(form.createdAt) }}</span>
        </div>
      </div>
    </CardContent>
  </Card>
</template>
