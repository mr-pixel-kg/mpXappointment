<script setup lang="ts">
import { computed, ref } from "vue";
import { useRoute } from "vue-router";
import { Edit, MoreHorizontal, Plus, Trash2 } from "lucide-vue-next";
import { toast } from "vue-sonner";

import CalendarAccessModal from "./CalendarAccessModal.vue";
import CalendarAccessEditModal from "./CalendarAccessEditModal.vue";

import CalendarService, { Calendar } from "@/services/calendar.service.ts";
import { useAuthStore } from "@/stores/auth.store";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Separator } from "@/components/ui/separator";
import {
  Contributor,
  ContributorRole,
} from "@/services/contributor.service.ts";

interface Props {
  calendar: Calendar;
}

const props = defineProps<Props>();
const route = useRoute();
const authStore = useAuthStore();

const nameFilter = ref("");
const grantAccessDialogOpen = ref(false);
const editAccessDialogOpen = ref(false);
const deleteAlertOpen = ref(false);
const accessToEdit = ref<Contributor | null>(null);
const accessToDelete = ref<Contributor | null>(null);

const emit = defineEmits<{
  refreshData: [];
}>();

const accessList = computed<Contributor[]>(() => {
  return props.calendar.contributors || [];
});

const currentUserAccess = computed(() => {
  return accessList.value.find(
    (contributor) => contributor.membership?.user?.id === authStore.user?.id,
  );
});

const canManageAccess = computed(() => {
  return (
    currentUserAccess.value?.role === ContributorRole.CREATOR ||
    currentUserAccess.value?.role === ContributorRole.MANAGER
  );
});

const filteredAccessList = computed(() => {
  if (!nameFilter.value.trim()) return accessList.value;

  const term = nameFilter.value.toLowerCase();
  return accessList.value.filter((contributor) => {
    if (!contributor.membership?.user) return false;

    const user = contributor.membership.user;
    const fullName = `${user.firstName} ${user.lastName}`.toLowerCase();
    const email = user.email.toLowerCase();

    return fullName.includes(term) || email.includes(term);
  });
});

const getAccessLevelBadgeVariant = (role: ContributorRole) => {
  switch (role) {
    case ContributorRole.CREATOR:
      return "outline";
    case ContributorRole.MANAGER:
      return "secondary";
    case ContributorRole.CONTRIBUTOR:
      return "default";
    case ContributorRole.SPECTATOR:
    default:
      return "default";
  }
};

const getAccessLevelLabel = (role: ContributorRole) => {
  switch (role) {
    case ContributorRole.CREATOR:
      return "Creator";
    case ContributorRole.MANAGER:
      return "Manager";
    case ContributorRole.CONTRIBUTOR:
      return "Contributor";
    case ContributorRole.SPECTATOR:
    default:
      return "Spectator";
  }
};

const getUserInitials = (firstName: string, lastName: string) => {
  return `${firstName[0] || ""}${lastName[0] || ""}`.toUpperCase();
};

const openGrantAccessModal = () => {
  grantAccessDialogOpen.value = true;
};

const handleEdit = (access: Contributor) => {
  accessToEdit.value = access;
  editAccessDialogOpen.value = true;
};

const handleDelete = (access: Contributor) => {
  accessToDelete.value = access;
  deleteAlertOpen.value = true;
};

const confirmDelete = async () => {
  if (!accessToDelete.value?.membership?.id) {
    toast.error("Invalid access record");
    return;
  }

  try {
    await CalendarService.removeContributor(
      route.params.orgId as string,
      props.calendar.id,
      accessToDelete.value.membership.id,
    );

    toast.success("Access revoked successfully");
    emit("refreshData");
  } catch (error: any) {
    console.error("Failed to revoke access:", error);
    toast.error(error?.message || "Failed to revoke access.");
  } finally {
    deleteAlertOpen.value = false;
    accessToDelete.value = null;
  }
};

const handleAccessGranted = () => {
  grantAccessDialogOpen.value = false;
  emit("refreshData");
};

const handleAccessUpdated = () => {
  editAccessDialogOpen.value = false;
  accessToEdit.value = null;
  emit("refreshData");
};

const closeGrantAccessModal = () => {
  grantAccessDialogOpen.value = false;
};

const closeEditAccessModal = () => {
  editAccessDialogOpen.value = false;
  accessToEdit.value = null;
};

const closeDeleteAlert = () => {
  deleteAlertOpen.value = false;
  accessToDelete.value = null;
};

const isCurrentUser = (contributor: Contributor) => {
  return contributor.membership?.user?.id === authStore.user?.id;
};
</script>

<template>
  <div class="space-y-4 mt-5 w-full">
    <div class="flex items-center justify-between">
      <div class="space-y-1">
        <h3 class="text-xl font-semibold">Calendar Access</h3>
        <p class="text-sm text-muted-foreground">
          Manage who can access this calendar and their permission levels
        </p>
      </div>
      <Button
        v-if="canManageAccess"
        class="gap-2"
        @click="openGrantAccessModal"
      >
        <Plus class="h-4 w-4" />
        Grant Access
      </Button>
    </div>

    <Separator />

    <div class="flex items-center space-x-2">
      <Input
        v-model="nameFilter"
        placeholder="Search by name or email..."
        class="max-w-sm"
      />
    </div>

    <Table>
      <TableHeader>
        <TableRow>
          <TableHead class="w-12">Avatar</TableHead>
          <TableHead>Name</TableHead>
          <TableHead>Email</TableHead>
          <TableHead>Access Level</TableHead>
          <TableHead v-if="canManageAccess" class="w-12">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow
          v-for="access in filteredAccessList"
          :key="access.id"
          class="h-16"
        >
          <TableCell>
            <Avatar class="h-8 rounded-md w-8">
              <AvatarImage
                v-if="access.membership?.user?.profilePicture?.url"
                class="rounded-none"
                :src="access.membership.user.profilePicture.url"
                :alt="`${access.membership.user.firstName} ${access.membership.user.lastName}`"
              />
              <AvatarFallback
                v-if="access.membership?.user"
                class="text-xs rounded-none"
              >
                {{
                  getUserInitials(
                    access.membership.user.firstName,
                    access.membership.user.lastName,
                  )
                }}
              </AvatarFallback>
            </Avatar>
          </TableCell>

          <TableCell class="font-medium">
            <span v-if="access.membership?.user">
              {{ access.membership.user.firstName }}
              {{ access.membership.user.lastName }}
            </span>
            <Badge v-if="isCurrentUser(access)" variant="outline" class="ml-2">
              You
            </Badge>
          </TableCell>

          <TableCell class="text-muted-foreground">
            {{
              access.membership?.user?.email ||
              access.membership?.inviteToken?.email ||
              "N/A"
            }}
          </TableCell>

          <TableCell>
            <Badge :variant="getAccessLevelBadgeVariant(access.role)">
              {{ getAccessLevelLabel(access.role) }}
            </Badge>
          </TableCell>

          <TableCell v-if="canManageAccess">
            <DropdownMenu
              v-if="
                !isCurrentUser(access) &&
                access.role !== ContributorRole.CREATOR
              "
            >
              <DropdownMenuTrigger as-child>
                <Button variant="ghost" size="icon" class="h-8 w-8">
                  <MoreHorizontal class="h-4 w-4" />
                  <span class="sr-only">Open menu</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem class="gap-2" @click="handleEdit(access)">
                  <Edit class="h-4 w-4" />
                  Edit Access
                </DropdownMenuItem>
                <DropdownMenuItem
                  class="gap-2 text-destructive focus:text-destructive"
                  @click="handleDelete(access)"
                >
                  <Trash2 class="h-4 w-4" />
                  Revoke Access
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </TableCell>
        </TableRow>

        <TableRow v-if="filteredAccessList.length === 0">
          <TableCell
            :colspan="canManageAccess ? 6 : 5"
            class="text-center py-8"
          >
            <div class="text-muted-foreground">
              {{
                nameFilter
                  ? "No access records match your search."
                  : "No access records found."
              }}
            </div>
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>

    <CalendarAccessModal
      v-model:open="grantAccessDialogOpen"
      :organization-id="route.params.orgId as string"
      :calendar-id="calendar.id"
      :existing-access="accessList"
      @success="handleAccessGranted"
      @close="closeGrantAccessModal"
    />

    <CalendarAccessEditModal
      v-model:open="editAccessDialogOpen"
      :organization-id="route.params.orgId as string"
      :calendar-id="calendar.id"
      :access-record="accessToEdit"
      @success="handleAccessUpdated"
      @close="closeEditAccessModal"
    />

    <AlertDialog v-model:open="deleteAlertOpen">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Revoke Calendar Access</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to revoke calendar access for
            <strong v-if="accessToDelete?.membership?.user">
              {{ accessToDelete.membership.user.firstName }}
              {{ accessToDelete.membership.user.lastName }} </strong
            >? This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel @click="closeDeleteAlert">
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            class="bg-destructive hover:bg-destructive/90"
            @click="confirmDelete"
          >
            Revoke Access
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
