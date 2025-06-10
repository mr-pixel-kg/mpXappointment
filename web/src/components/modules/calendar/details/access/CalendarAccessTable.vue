<script setup lang="ts">
import { ref, computed } from "vue";
import { useRoute } from "vue-router";
import { Edit, Trash2, Plus, MoreHorizontal } from "lucide-vue-next";
import { toast } from "vue-sonner";

import CalendarAccessModal from "./CalendarAccessModal.vue";
import CalendarAccessEditModal from "./CalendarAccessEditModal.vue";

import { CalendarService } from "@/services";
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

interface Props {
  calendar: CalendarService.Calendar;
}

const props = defineProps<Props>();

const authStore = useAuthStore();
const route = useRoute();

const nameFilter = ref("");
const grantAccessDialogOpen = ref(false);
const editAccessDialogOpen = ref(false);
const deleteAlertOpen = ref(false);
const accessToEdit = ref<CalendarService.CalendarAccess | null>(null);
const accessToDelete = ref<CalendarService.CalendarAccess | null>(null);

const emit = defineEmits<{
  refreshData: [];
}>();

const accessList = computed<CalendarService.CalendarAccess[]>(() => {
  const list = props.calendar.accessList || [];
  const creator = props.calendar.createdBy.user;

  const creatorInList = list.some(
    (access) => access.member.user.id === creator.id,
  );

  if (!creatorInList) {
    return [
      ...list,
      {
        id: creator.id,
        accessLevel: "write",
        createdAt: props.calendar.createdAt,
        member: {
          user: creator,
        },
      } as CalendarService.CalendarAccess,
    ];
  }

  return list;
});

const canManageAccess = computed(
  () => authStore.user?.id === props.calendar.createdBy.user.id,
);

const filteredAccessList = computed(() => {
  if (!nameFilter.value.trim()) return accessList.value;

  const searchTerm = nameFilter.value.toLowerCase();
  return accessList.value.filter((access) => {
    const fullName =
      `${access.member.user.firstName} ${access.member.user.lastName}`.toLowerCase();
    const email = access.member.user.email.toLowerCase();
    return fullName.includes(searchTerm) || email.includes(searchTerm);
  });
});

const getAccessLevelBadgeVariant = (level: string) => {
  switch (level) {
    case "write":
      return "default";
    case "read":
      return "secondary";
    default:
      return "outline" as const;
  }
};

const getAccessLevelLabel = (level: string) => {
  switch (level) {
    case "write":
      return "Write";
    case "read":
      return "Read";
    default:
      return level.charAt(0).toUpperCase() + level.slice(1);
  }
};

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const getUserInitials = (firstName: string, lastName: string) => {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
};

const openGrantAccessModal = () => {
  grantAccessDialogOpen.value = true;
};

const handleEdit = (access: CalendarService.CalendarAccess) => {
  accessToEdit.value = access;
  editAccessDialogOpen.value = true;
};

const handleDelete = (access: CalendarService.CalendarAccess) => {
  accessToDelete.value = access;
  deleteAlertOpen.value = true;
};

const confirmDelete = async () => {
  if (!accessToDelete.value) return;

  try {
    await CalendarService.revokeCalendarAccess(
      route.params.orgId as string,
      props.calendar.id,
      accessToDelete.value.member.user.id,
    );
    toast.success("Access revoked successfully");
    emit("refreshData");
  } catch (error: any) {
    toast.error(
      error?.response?.data?.message ||
        "Failed to revoke access. Please try again.",
    );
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

    <div class="rounded-md">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead class="w-12">Avatar</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Access Level</TableHead>
            <TableHead>Granted</TableHead>
            <TableHead v-if="canManageAccess" class="w-12">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow
            v-for="access in filteredAccessList"
            :key="access.member.user.id"
            class="h-16"
          >
            <TableCell>
              <Avatar class="h-8 rounded-md w-8">
                <AvatarImage
                  class="rounded-none"
                  :src="access.member.user.pfp?.url || ''"
                  :alt="`${access.member.user.firstName} ${access.member.user.lastName}`"
                />
                <AvatarFallback class="text-xs rounded-none">
                  {{
                    getUserInitials(
                      access.member.user.firstName,
                      access.member.user.lastName,
                    )
                  }}
                </AvatarFallback>
              </Avatar>
            </TableCell>

            <TableCell class="font-medium">
              {{ access.member.user.firstName }}
              {{ access.member.user.lastName }}
              <Badge
                v-if="access.member.user.id === authStore.user?.id"
                variant="outline"
                class="ml-2"
              >
                You
              </Badge>
            </TableCell>

            <TableCell class="text-muted-foreground">
              {{ access.member.user.email }}
            </TableCell>

            <TableCell>
              <Badge :variant="getAccessLevelBadgeVariant(access.accessLevel)">
                {{ getAccessLevelLabel(access.accessLevel) }}
              </Badge>
            </TableCell>

            <TableCell class="text-muted-foreground">
              {{ formatDate(access.createdAt) }}
            </TableCell>

            <TableCell v-if="canManageAccess">
              <DropdownMenu v-if="access.member.user.id !== authStore.user?.id">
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
    </div>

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
            <strong v-if="accessToDelete">
              {{ accessToDelete.member.user.firstName }}
              {{ accessToDelete.member.user.lastName }} </strong
            >? This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel @click="closeDeleteAlert"
            >Cancel</AlertDialogCancel
          >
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
