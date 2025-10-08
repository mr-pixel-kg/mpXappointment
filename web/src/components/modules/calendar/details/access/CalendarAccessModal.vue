<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { useForm } from "vee-validate";
import { toTypedSchema } from "@vee-validate/zod";
import * as z from "zod";
import { toast } from "vue-sonner";
import { Loader2 } from "lucide-vue-next";

import CalendarService from "@/services/calendar.service.ts";
import MembershipService, {
  Membership,
} from "@/services/membership.service.ts";
import {
  Contributor,
  ContributorRole,
} from "@/services/contributor.service.ts";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";

interface Props {
  open: boolean;
  organizationId: string;
  calendarId: string;
  existingAccess: Contributor[];
}

interface Emits {
  (e: "update:open", value: boolean): void;
  (e: "success"): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

const members = ref<Membership[]>([]);
const isLoadingMembers = ref(false);

const formSchema = toTypedSchema(
  z.object({
    membershipId: z.string().min(1, "Please select a member"),
    role: z.nativeEnum(ContributorRole),
  }),
);

const form = useForm({
  validationSchema: formSchema,
  initialValues: {
    membershipId: "",
    role: ContributorRole.CONTRIBUTOR,
  },
});

const availableMembers = computed(() => {
  const existingMembershipIds = new Set(
    props.existingAccess
      .map((contributor) => contributor.membership?.id)
      .filter(Boolean),
  );
  return members.value.filter(
    (member) =>
      member.status === "active" && !existingMembershipIds.has(member.id),
  );
});

const fetchMembers = async () => {
  if (!props.organizationId) return;

  isLoadingMembers.value = true;
  try {
    const paginatedMembers = await MembershipService.list(props.organizationId);
    members.value = paginatedMembers.data;
  } catch (error) {
    console.error("Failed to fetch members:", error);
    toast.error("Failed to load members");
  } finally {
    isLoadingMembers.value = false;
  }
};

const handleOpenChange = (value: boolean) => {
  emit("update:open", value);
  if (!value) {
    form.resetForm();
  }
};

const onSubmit = form.handleSubmit(async (values) => {
  try {
    await CalendarService.addContributor(
      props.organizationId,
      props.calendarId,
      values.membershipId,
      values.role,
    );

    const selectedMember = members.value.find(
      (m) => m.id === values.membershipId,
    );
    if (selectedMember && selectedMember.user) {
      toast.success(
        `Access granted to ${selectedMember.user.firstName} ${selectedMember.user.lastName}`,
      );
    } else {
      toast.success("Access granted successfully");
    }

    emit("success");
    emit("update:open", false);
  } catch (error: any) {
    console.error("Failed to grant access:", error);
    toast.error(error?.message || "Failed to grant access");
  }
});

const getRoleLabel = (role: ContributorRole) => {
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

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      fetchMembers();
    }
  },
  { immediate: true },
);
</script>

<template>
  <Dialog :open="open" @update:open="handleOpenChange">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>Grant Calendar Access</DialogTitle>
        <DialogDescription>
          Give a member access to this calendar
        </DialogDescription>
      </DialogHeader>

      <form class="space-y-4" @submit.prevent="onSubmit">
        <FormField v-slot="{ componentField }" name="membershipId">
          <FormItem>
            <FormLabel>Member</FormLabel>
            <FormControl>
              <Select v-bind="componentField" :disabled="isLoadingMembers">
                <SelectTrigger>
                  <SelectValue
                    :placeholder="
                      isLoadingMembers
                        ? 'Loading members...'
                        : 'Select a member'
                    "
                  />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem
                    v-for="member in availableMembers"
                    :key="member.id"
                    :value="member.id"
                  >
                    {{ member.user?.firstName }} {{ member.user?.lastName }}
                    <span class="text-muted-foreground ml-1">
                      ({{ member.user?.email }})
                    </span>
                  </SelectItem>
                </SelectContent>
              </Select>
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="role">
          <FormItem>
            <FormLabel>Access Level</FormLabel>
            <FormControl>
              <Select v-bind="componentField">
                <SelectTrigger>
                  <SelectValue placeholder="Select access level" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem
                    v-for="role in Object.values(ContributorRole)"
                    :key="role"
                    :disabled="role === ContributorRole.CREATOR"
                    :value="role"
                  >
                    <div class="flex flex-col">
                      <span class="font-medium">{{ getRoleLabel(role) }}</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <div class="flex justify-end gap-2 pt-4">
          <Button
            type="button"
            variant="outline"
            @click="handleOpenChange(false)"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            :disabled="form.isSubmitting.value || isLoadingMembers"
          >
            <Loader2
              v-if="form.isSubmitting.value"
              class="mr-2 h-4 w-4 animate-spin"
            />
            {{ form.isSubmitting.value ? "Granting..." : "Grant Access" }}
          </Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>
</template>
