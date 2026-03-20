<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import type { AuditLogDetailResponseDto } from '@/types';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import AuditValueDisplay from './AuditValueDisplay.vue';

defineProps<{
  changes: AuditLogDetailResponseDto['changes'];
}>();

const { t } = useI18n();
</script>

<template>
  <Card v-if="changes && Object.keys(changes).length > 0">
    <CardHeader>
      <CardTitle>{{ t('admin.audit.changes.title') }}</CardTitle>
      <CardDescription>{{ t('admin.audit.changes.description') }}</CardDescription>
    </CardHeader>
    <CardContent>
      <div class="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{{ t('admin.audit.changes.field') }}</TableHead>
              <TableHead>{{ t('admin.audit.changes.oldValue') }}</TableHead>
              <TableHead>{{ t('admin.audit.changes.newValue') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow
              v-for="(change, field) in changes"
              :key="String(field)"
            >
              <TableCell class="align-top font-medium">
                {{ field }}
              </TableCell>
              <TableCell class="align-top">
                <AuditValueDisplay :value="(change as { old?: unknown })?.old" />
              </TableCell>
              <TableCell class="align-top">
                <AuditValueDisplay :value="(change as { new?: unknown })?.new" />
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </CardContent>
  </Card>
</template>
