<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { Copy, Link, MoreHorizontal, UserPlus, XCircle } from 'lucide-vue-next';
import type { InvitationResponseDto, OrganizationRole, PaginationMeta } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import ListPagination from '@/components/ListPagination.vue';
import PermissionButton from '@/components/PermissionButton.vue';

const { t } = useI18n();

const SEARCH_THRESHOLD = 5;

const props = defineProps<{
  invitations: InvitationResponseDto[];
  meta: PaginationMeta | null;
  isLoading?: boolean;
  searchValue: string;
  canManage?: boolean;
  canShare?: boolean;
}>();

const emit = defineEmits<{
  invite: [];
  revoke: [invitationId: string];
  copyCode: [invitationId: string];
  copyLink: [invitationId: string];
  'update:searchValue': [value: string];
  pageChange: [page: number];
  pageSizeChange: [size: number];
}>();

const showRevokeDialog = ref(false);
const invitationToRevoke = ref<InvitationResponseDto | null>(null);

const roleLabels: Record<OrganizationRole, string> = {
  owner: t('roles.organization.owner'),
  admin: t('roles.organization.admin'),
  member: t('roles.organization.member'),
};

const showSearch = computed(
  () => !!props.searchValue || (props.meta?.totalItems ?? 0) > SEARCH_THRESHOLD,
);

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString(undefined, { dateStyle: 'medium' });
}

function handleRevokeClick(invitation: InvitationResponseDto) {
  invitationToRevoke.value = invitation;
  showRevokeDialog.value = true;
}

function confirmRevoke() {
  if (invitationToRevoke.value) {
    emit('revoke', invitationToRevoke.value.id);
  }
  showRevokeDialog.value = false;
  invitationToRevoke.value = null;
}
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between gap-4">
      <Input
        v-if="showSearch"
        :model-value="props.searchValue"
        :placeholder="t('organizations.settings.invitationsManager.searchPlaceholder')"
        class="max-w-sm"
        @update:model-value="(value) => emit('update:searchValue', String(value))"
      />
      <PermissionButton
        :allowed="!!props.canManage"
        class="ml-auto"
        @click="emit('invite')"
      >
        <UserPlus class="mr-2 h-4 w-4" />
        {{ t('organizations.settings.invitationsManager.invite') }}
      </PermissionButton>
    </div>

    <div class="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{{ t('organizations.settings.invitationsManager.email') }}</TableHead>
            <TableHead>{{ t('organizations.settings.invitationsManager.role') }}</TableHead>
            <TableHead>{{ t('organizations.settings.invitationsManager.expiresAt') }}</TableHead>
            <TableHead class="w-12.5" />
          </TableRow>
        </TableHeader>
        <TableBody>
          <template v-if="props.invitations.length">
            <TableRow
              v-for="invitation in props.invitations"
              :key="invitation.id"
            >
              <TableCell class="font-medium">
                {{ invitation.email }}
              </TableCell>
              <TableCell class="text-muted-foreground">
                {{ roleLabels[invitation.role] }}
              </TableCell>
              <TableCell class="text-muted-foreground">
                {{ formatDate(invitation.expiresAt) }}
              </TableCell>
              <TableCell class="text-right">
                <DropdownMenu v-if="props.canShare || props.canManage">
                  <DropdownMenuTrigger as-child>
                    <Button
                      variant="ghost"
                      size="icon"
                      class="h-8 w-8"
                    >
                      <MoreHorizontal class="h-4 w-4" />
                      <span class="sr-only">{{ t('common.actions.openMenu') }}</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <template v-if="props.canShare">
                      <DropdownMenuItem @click="emit('copyLink', invitation.id)">
                        <Link class="mr-2 h-4 w-4" />
                        {{ t('organizations.settings.invitationsManager.copyLink') }}
                      </DropdownMenuItem>
                      <DropdownMenuItem @click="emit('copyCode', invitation.id)">
                        <Copy class="mr-2 h-4 w-4" />
                        {{ t('organizations.settings.invitationsManager.copyCode') }}
                      </DropdownMenuItem>
                    </template>
                    <DropdownMenuSeparator v-if="props.canShare && props.canManage" />
                    <DropdownMenuItem
                      v-if="props.canManage"
                      class="text-destructive focus:text-destructive"
                      @click="handleRevokeClick(invitation)"
                    >
                      <XCircle class="mr-2 h-4 w-4" />
                      {{ t('organizations.settings.invitationsManager.revoke') }}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          </template>
          <TableRow v-else>
            <TableCell
              :colspan="4"
              class="text-muted-foreground h-24 text-center"
            >
              {{ t('organizations.settings.invitationsManager.empty') }}
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>

    <ListPagination
      :meta="props.meta"
      :page-sizes="[5, 10, 20]"
      :is-loading="props.isLoading"
      @page-change="(page) => emit('pageChange', page)"
      @page-size-change="(size) => emit('pageSizeChange', size)"
    />

    <AlertDialog v-model:open="showRevokeDialog">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {{
              t('organizations.settings.invitationsManager.revokeConfirmTitle', {
                email: invitationToRevoke?.email ?? '',
              })
            }}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {{ t('organizations.settings.invitationsManager.revokeConfirmDescription') }}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{{ t('common.actions.cancel') }}</AlertDialogCancel>
          <AlertDialogAction
            class="bg-destructive hover:bg-destructive/90 text-white"
            @click="confirmRevoke"
          >
            {{ t('organizations.settings.invitationsManager.revoke') }}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
