<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import type { AdminUserDetailResponseDto } from '@/types';
import { formatRelativeTime } from '@/utils/formatRelativeTime';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

defineProps<{
  memberships: AdminUserDetailResponseDto['memberships'];
}>();

const emit = defineEmits<{
  viewOrganization: [organizationId: string];
}>();

const { t } = useI18n();
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ t('admin.users.memberships.title') }}</CardTitle>
      <CardDescription>{{ t('admin.users.memberships.description') }}</CardDescription>
    </CardHeader>
    <CardContent>
      <div v-if="memberships.length === 0" class="text-muted-foreground py-8 text-center text-sm">
        {{ t('admin.users.memberships.noMemberships') }}
      </div>
      <div v-else class="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{{ t('admin.users.memberships.organization') }}</TableHead>
              <TableHead>{{ t('admin.labels.role') }}</TableHead>
              <TableHead>{{ t('admin.users.memberships.joined') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow
              v-for="membership in memberships"
              :key="membership.organizationId"
              class="cursor-pointer"
              @click="emit('viewOrganization', membership.organizationId)"
            >
              <TableCell>
                <div>
                  <div class="font-medium">{{ membership.organizationName }}</div>
                  <div class="text-muted-foreground text-sm">
                    {{ membership.organizationSlug }}
                  </div>
                </div>
              </TableCell>
              <TableCell>
                <Badge variant="secondary">
                  {{ t(`roles.organization.${membership.role}`) }}
                </Badge>
              </TableCell>
              <TableCell class="text-muted-foreground">
                {{ formatRelativeTime(membership.joinedAt) }}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </CardContent>
  </Card>
</template>
