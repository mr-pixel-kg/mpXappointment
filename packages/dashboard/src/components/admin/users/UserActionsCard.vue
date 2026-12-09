<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Mail, LogOut, Trash2, UserRoundCheck } from 'lucide-vue-next';
import type { AdminUserDetailResponseDto } from '@/types';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

defineProps<{
  user: AdminUserDetailResponseDto;
  isUpdating: boolean;
  sessionsCount: number;
  canImpersonate: boolean;
}>();

const emit = defineEmits<{
  openPasswordReset: [];
  openInvalidateSessions: [];
  openDelete: [];
  openImpersonate: [];
}>();

const { t } = useI18n();
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ t('admin.users.actionsCard.title') }}</CardTitle>
      <CardDescription>{{ t('admin.users.actionsCard.description') }}</CardDescription>
    </CardHeader>
    <CardContent class="space-y-4">
      <div class="flex flex-wrap gap-3">
        <Button
          variant="outline"
          :disabled="isUpdating"
          @click="emit('openPasswordReset')"
        >
          <Mail class="mr-2 h-4 w-4" />
          {{ t('admin.users.actionsCard.sendPasswordReset') }}
        </Button>

        <Button
          variant="outline"
          :disabled="isUpdating || sessionsCount === 0"
          @click="emit('openInvalidateSessions')"
        >
          <LogOut class="mr-2 h-4 w-4" />
          {{ t('admin.users.actionsCard.invalidateSessions') }}
        </Button>

        <Button
          v-if="canImpersonate"
          variant="outline"
          :disabled="isUpdating"
          @click="emit('openImpersonate')"
        >
          <UserRoundCheck class="mr-2 h-4 w-4" />
          {{ t('admin.users.actionsCard.impersonate') }}
        </Button>
      </div>

      <Separator />

      <div>
        <h4 class="text-destructive mb-2 text-sm font-medium">
          {{ t('admin.users.actionsCard.dangerZone') }}
        </h4>
        <Button
          variant="destructive"
          :disabled="isUpdating"
          @click="emit('openDelete')"
        >
          <Trash2 class="mr-2 h-4 w-4" />
          {{ t('admin.users.actionsCard.deleteUser') }}
        </Button>
      </div>
    </CardContent>
  </Card>
</template>
