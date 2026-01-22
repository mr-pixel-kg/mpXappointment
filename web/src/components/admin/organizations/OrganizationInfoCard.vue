<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import type { OrganizationResponseDto } from '@/types';
import { formatRelativeTime } from '@/utils/formatRelativeTime';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';

defineProps<{
  organization: OrganizationResponseDto;
}>();

const { t } = useI18n();

function getInitials(org: OrganizationResponseDto): string {
  return org.name.slice(0, 2).toUpperCase();
}
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ t('admin.organizations.info.title') }}</CardTitle>
      <CardDescription>{{ t('admin.organizations.info.description') }}</CardDescription>
    </CardHeader>
    <CardContent class="space-y-4">
      <div class="flex items-center gap-4">
        <Avatar class="h-16 w-16">
          <AvatarImage
            v-if="organization.logo?.url"
            :src="organization.logo.url"
            :alt="organization.name"
          />
          <AvatarFallback class="text-lg">{{ getInitials(organization) }}</AvatarFallback>
        </Avatar>
        <div>
          <h3 class="text-lg font-semibold">{{ organization.name }}</h3>
          <p class="text-muted-foreground">{{ organization.slug }}</p>
        </div>
      </div>

      <Separator />

      <div class="grid gap-3">
        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{ t('admin.common.id') }}</span>
          <span class="font-mono text-sm">{{ organization.id }}</span>
        </div>

        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{ t('admin.common.ownerId') }}</span>
          <span class="font-mono text-sm">{{ organization.ownerId }}</span>
        </div>

        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{ t('admin.common.paid') }}</span>
          <Badge :variant="organization.paid ? 'default' : 'secondary'">
            {{ organization.paid ? t('organizations.plan.paid') : t('organizations.plan.free') }}
          </Badge>
        </div>

        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{ t('admin.labels.created') }}</span>
          <span class="font-medium">{{ formatRelativeTime(organization.createdAt) }}</span>
        </div>
      </div>
    </CardContent>
  </Card>
</template>
