<script setup lang="ts">
import { onMounted, ref, computed, h, watch } from "vue";
import {
  useVueTable,
  getCoreRowModel,
  getPaginationRowModel,
  FlexRender,
} from "@tanstack/vue-table";
import { useRoute } from "vue-router";
import { Ellipsis } from "lucide-vue-next";
import { toast } from "vue-sonner";

import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { MemberService } from "@/services";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import MemberInviteModal from "@/components/modules/organization/member/MemberInviteModal.vue";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import ConfirmDialog from "@/components/common/ConfirmDialogDelete.vue";
import MemberEditModal from "@/components/modules/organization/member/MemberEditModal.vue";
import { useAuthStore } from "@/stores/auth.store.ts";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
const authStore = useAuthStore();
const route = useRoute();
const members = ref<MemberService.Member[]>([]);
const nameFilter = ref("");
const inviteDialogOpen = ref(false);
const confirmDialogOpen = ref(false);
const editDialogOpen = ref(false);
const memberToRemove = ref<MemberService.Member | null>(null);
const memberToEdit = ref<MemberService.Member | null>(null);

function handleEdit(member: MemberService.Member) {
  memberToEdit.value = member;
  editDialogOpen.value = true;
}
function handleRemove(member: MemberService.Member) {
  memberToRemove.value = member;
  confirmDialogOpen.value = true;
}

async function confirmRemove() {
  if (memberToRemove.value) {
    await MemberService.removeMember(
      route.params.orgId as string,
      memberToRemove.value.id,
    );
    await fetchMembers();
    toast.success("User Successfully removed");
  }
  confirmDialogOpen.value = false;
  memberToRemove.value = null;
}
const currentUserMembership = computed(() => {
  return (
    members.value.find((member) => member.user.id === authStore.user?.id) ||
    null
  );
});

const filteredData = computed(() =>
  members.value.filter((member: MemberService.Member) =>
    `${member.user.firstName} ${member.user.lastName}`
      .toLowerCase()
      .includes(nameFilter.value.toLowerCase()),
  ),
);

const fetchMembers = async () => {
  const orgIdParam = route.params.orgId;
  const orgId = Array.isArray(orgIdParam) ? orgIdParam[0] : orgIdParam;

  if (orgId) {
    members.value = await MemberService.fetchMembers(orgId);
  }
};

onMounted(fetchMembers);

watch(
  () => route.params.orgId,
  () => {
    fetchMembers();
  },
);

const columns = [
  {
    accessorKey: "pfp",
    header: "Avatar",
    cell: ({ row }: any) => {
      const member = row.original as MemberService.Member;
      const pfpUrl = member.user.pfp?.url;

      return h(
        Avatar,
        {},
        {
          default: () => [
            h(AvatarImage, {
              src: pfpUrl || "",
              alt: "pfp",
            }),
            h(
              AvatarFallback,
              {},
              () =>
                member.user.firstName.charAt(0).toUpperCase() +
                member.user.lastName.charAt(0).toUpperCase(),
            ),
          ],
        },
      );
    },
  },
  {
    accessorKey: "name",
    header: "Name",
    cell: ({ row }: any) => {
      const member = row.original as MemberService.Member;
      const name = `${member.user.firstName} ${member.user.lastName}`;

      if (!member.isActive) {
        return h("div", { class: "flex items-center gap-2" }, [
          h("span", name),
          h(Badge, { variant: "outline" }, () => "Invited"),
        ]);
      }

      return name;
    },
  },
  {
    accessorKey: "email",
    header: "Email",
    cell: ({ row }: any) => row.original.user.email,
  },
  {
    accessorKey: "role",
    header: "Role",
    cell: ({ row }: any) => {
      const role = row.getValue("role");

      let variant: "destructive" | "secondary" | "default" = "default";
      let label = "";

      switch (role) {
        case "admin":
          variant = "destructive";
          label = "Admin";
          break;
        case "member":
          variant = "secondary";
          label = "Member";
          break;
        default:
          label =
            typeof role === "string"
              ? role.charAt(0).toUpperCase() + role.slice(1)
              : String(role);
      }

      return h(Badge, { variant }, () => label);
    },
  },
];

const table = useVueTable({
  data: filteredData,
  columns,
  getCoreRowModel: getCoreRowModel(),
  getPaginationRowModel: getPaginationRowModel(),
});

function handleMemberInvited() {
  fetchMembers();
  inviteDialogOpen.value = false;
}

function handleMemberUpdated() {
  fetchMembers();
}
</script>

<template>
  <div class="w-full max-w-4xl mx-auto">
    <div class="flex items-center justify-between space-x-2 py-4">
      <Input
        v-model="nameFilter"
        placeholder="Search by name..."
        class="max-w-sm"
      />
      <Button class="cursor-pointer" @click="inviteDialogOpen = true">
        Invite
      </Button>
    </div>

    <Table class="table-fixed w-full">
      <TableHeader>
        <TableRow
          v-for="headerGroup in table.getHeaderGroups()"
          :key="headerGroup.id"
        >
          <TableHead v-for="header in headerGroup.headers" :key="header.id">
            <div v-if="!header.isPlaceholder">
              {{ header.column.columnDef.header }}
            </div>
          </TableHead>
          <TableHead
            v-if="currentUserMembership?.role === 'admin'"
            class="w-15"
          ></TableHead>
        </TableRow>
      </TableHeader>

      <TableBody>
        <template v-if="table.getRowModel().rows.length">
          <TableRow
            v-for="row in table.getRowModel().rows"
            :key="row.id"
            class="h-14"
          >
            <TableCell v-for="cell in row.getVisibleCells()" :key="cell.id">
              <FlexRender
                :render="cell.column.columnDef.cell"
                :props="cell.getContext()"
              />
            </TableCell>

            <TableCell v-if="currentUserMembership?.role === 'admin'">
              <DropdownMenu v-if="authStore?.user?.id !== row.original.user.id">
                <DropdownMenuTrigger>
                  <Button variant="ghost" size="icon">
                    <Ellipsis />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem @click="handleEdit(row.original)">
                    Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    class="text-red-600"
                    @click="handleRemove(row.original)"
                  >
                    Remove
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Badge v-else> You </Badge>
            </TableCell>
          </TableRow>
        </template>
        <TableRow v-else>
          <TableCell :colspan="columns.length + 1" class="text-center py-6">
            No members found.
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  </div>
  <MemberInviteModal
    :open="inviteDialogOpen"
    :organization-id="route.params.orgId as string"
    @update:open="(val) => (inviteDialogOpen = val)"
    @invited="handleMemberInvited"
  />
  <MemberEditModal
    :open="editDialogOpen"
    :organization-id="route.params.orgId as string"
    :member="memberToEdit"
    @update:open="(val) => (editDialogOpen = val)"
    @updated="handleMemberUpdated"
  />
  <ConfirmDialog
    :open="confirmDialogOpen"
    title="Remove Member"
    message="Are you sure you want to remove this member? This action cannot be undone."
    confirm-text="Remove"
    cancel-text="Cancel"
    @update:open="confirmDialogOpen = $event"
    @confirm="confirmRemove"
  />
</template>
