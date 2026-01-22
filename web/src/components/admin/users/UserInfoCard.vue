<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { ShieldCheck } from 'lucide-vue-next';
import type { AdminUserDetailResponseDto } from '@/types';
import { Role } from '@/types';
import { formatRelativeTime } from '@/utils/formatRelativeTime';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const props = defineProps<{
  user: AdminUserDetailResponseDto;
  selectedRole: string;
  isUpdating: boolean;
}>();

const emit = defineEmits<{
  roleChange: [newRole: string | number | bigint | boolean | Record<string, unknown> | null];
}>();

const { t } = useI18n();

function getInitials(u: AdminUserDetailResponseDto): string {
  if (u.firstName && u.lastName) {
    return `${u.firstName[0]}${u.lastName[0]}`.toUpperCase();
  }
  return u.username.slice(0, 2).toUpperCase();
}

function getFullName(): string {
  return [props.user.firstName, props.user.lastName].filter(Boolean).join(' ');
}
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ t('admin.users.info.title') }}</CardTitle>
      <CardDescription>{{ t('admin.users.info.description') }}</CardDescription>
    </CardHeader>
    <CardContent class="space-y-4">
      <div class="flex items-center gap-4">
        <Avatar class="h-16 w-16">
          <AvatarImage v-if="user.avatar?.url" :src="user.avatar.url" :alt="user.username" />
          <AvatarFallback class="text-lg">{{ getInitials(user) }}</AvatarFallback>
        </Avatar>
        <div>
          <h3 class="text-lg font-semibold">{{ user.username }}</h3>
          <p v-if="getFullName()" class="text-muted-foreground">{{ getFullName() }}</p>
        </div>
      </div>

      <Separator />

      <div class="grid gap-3">
        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{ t('admin.labels.email') }}</span>
          <div class="flex items-center gap-2">
            <span class="font-medium">{{ user.email }}</span>
            <Badge
              :variant="user.emailVerifiedAt ? 'secondary' : 'outline'"
              :class="
                user.emailVerifiedAt
                  ? 'border-green-500/50 bg-green-500/10 text-green-600'
                  : 'text-muted-foreground'
              "
            >
              {{ user.emailVerifiedAt ? t('admin.common.verified') : t('admin.common.unverified') }}
            </Badge>
          </div>
        </div>

        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{ t('admin.labels.role') }}</span>
          <Select
            :model-value="selectedRole"
            :disabled="isUpdating"
            @update:model-value="emit('roleChange', $event)"
          >
            <SelectTrigger class="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem :value="Role.ADMIN">
                <div class="flex items-center gap-2">
                  <ShieldCheck class="h-4 w-4" />
                  {{ t('roles.admin') }}
                </div>
              </SelectItem>
              <SelectItem :value="Role.USER">
                {{ t('roles.user') }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{ t('admin.labels.created') }}</span>
          <span class="font-medium">{{ formatRelativeTime(user.createdAt) }}</span>
        </div>
      </div>
    </CardContent>
  </Card>
</template>
