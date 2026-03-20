<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Trash2 } from 'lucide-vue-next';
import type { OrganizationResponseDto } from '@/types';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

defineProps<{
  organization: OrganizationResponseDto;
  isUpdating: boolean;
}>();

const emit = defineEmits<{
  openDelete: [];
}>();

const { t } = useI18n();
</script>

<template>
  <Card class="border-destructive/50">
    <CardHeader>
      <CardTitle class="text-destructive">
        {{ t('admin.organizations.actions.title') }}
      </CardTitle>
      <CardDescription>{{ t('admin.organizations.actions.description') }}</CardDescription>
    </CardHeader>
    <CardContent>
      <div class="space-y-4">
        <div class="border-destructive/50 flex items-center justify-between rounded-lg border p-4">
          <div>
            <h4 class="text-sm font-medium">
              {{ t('admin.organizations.actions.deleteOrganization') }}
            </h4>
            <p class="text-muted-foreground text-sm">
              {{ t('admin.organizations.actions.deleteWarning') }}
            </p>
          </div>
          <Button
            variant="destructive"
            :disabled="isUpdating"
            @click="emit('openDelete')"
          >
            <Trash2 class="mr-2 h-4 w-4" />
            {{ t('common.actions.delete') }}
          </Button>
        </div>
      </div>
    </CardContent>
  </Card>
</template>
