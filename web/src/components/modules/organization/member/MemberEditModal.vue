<script setup lang="ts">
import { useForm } from "vee-validate";
import { toTypedSchema } from "@vee-validate/zod";
import * as z from "zod";
import { toast } from "vue-sonner";
import { Loader2 } from "lucide-vue-next";
import { watch } from "vue";

import MemberService, {
  Membership,
  MembershipRole,
} from "@/services/membership.service.ts";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogClose,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const props = defineProps<{
  open: boolean;
  organizationId: string;
  member: Membership | null;
}>();

const emit = defineEmits<{
  (e: "update:open", value: boolean): void;
  (e: "updated"): void;
}>();

const formSchema = toTypedSchema(
  z.object({
    role: z.enum(Object.values(MembershipRole) as [string, ...string[]]),
  }),
);

const { handleSubmit, isSubmitting, resetForm, setValues } = useForm({
  validationSchema: formSchema,
  initialValues: {
    role: MembershipRole.MEMBER,
  },
});

watch(
  () => props.member,
  (member) => {
    if (member) {
      setValues({ role: member.role });
    }
  },
  { immediate: true },
);

watch(
  () => props.open,
  (open) => {
    if (open && props.member) {
      resetForm({
        values: { role: props.member.role },
      });
    }
  },
  { immediate: true },
);

function updateOpen(value: boolean) {
  emit("update:open", value);
}

const onSubmit = handleSubmit(async (values) => {
  if (!props.member || !props.member.user) return;

  try {
    await MemberService.updateRole(props.organizationId, props.member.user.id, {
      role: values.role as MembershipRole,
    });
    toast.success(`Role updated successfully.`);
    emit("updated");
    emit("update:open", false);
  } catch (error: any) {
    toast.error(
      error?.response?.data?.message ||
        "Failed to update role. Please try again.",
    );
  }
});
</script>

<template>
  <Dialog :open="props.open" @update:open="updateOpen">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>Edit Membership</DialogTitle>
        <DialogDescription>
          of {{ props.member?.user?.firstName }}
          {{ props.member?.user?.lastName }}
        </DialogDescription>
      </DialogHeader>

      <form v-if="props.member" class="space-y-4" @submit.prevent="onSubmit">
        <FormField
          v-slot="{ componentField }"
          name="role"
          :initial-value="props.member?.role"
        >
          <FormItem>
            <FormLabel>Role</FormLabel>
            <FormControl>
              <Select v-bind="componentField">
                <SelectTrigger>
                  <SelectValue placeholder="Select a role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="member">Member</SelectItem>
                </SelectContent>
              </Select>
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <div class="flex justify-end gap-2 pt-2">
          <DialogClose as-child>
            <Button type="button" variant="outline">Cancel</Button>
          </DialogClose>
          <Button type="submit" :disabled="isSubmitting">
            <Loader2 v-if="isSubmitting" class="mr-2 h-4 w-4 animate-spin" />
            {{ isSubmitting ? "Updating..." : "Save Changes" }}
          </Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>
</template>
