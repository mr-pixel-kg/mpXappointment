<script setup lang="ts">
import { useForm } from "vee-validate";
import { toTypedSchema } from "@vee-validate/zod";
import * as z from "zod";
import { toast } from "vue-sonner";
import { Loader2 } from "lucide-vue-next";

import { MemberService } from "@/services";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const props = defineProps<{ open: boolean; organizationId: string }>();
const emit = defineEmits<{
  (e: "update:open", value: boolean): void;
  (e: "invited"): void;
}>();

const formSchema = toTypedSchema(
  z.object({
    email: z
      .string()
      .email("Invalid email address")
      .optional()
      .or(z.literal("")),
  }),
);

const { handleSubmit, isSubmitting, resetForm } = useForm({
  validationSchema: formSchema,
  initialValues: {
    email: "",
  },
});

function updateOpen(value: boolean) {
  emit("update:open", value);
  if (!value) resetForm();
}

const onSubmit = handleSubmit(async (values) => {
  try {
    await MemberService.inviteMember(
      props.organizationId,
      values?.email?.trim(),
    );
    toast.success(`Invitation sent to ${values.email}.`);
    emit("invited");
    emit("update:open", false);
  } catch (error: any) {
    toast.error(
      error?.response?.data?.message ||
        "Failed to send invitation. Please try again.",
    );
  }
});
</script>

<template>
  <Dialog :open="props.open" @update:open="updateOpen">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>Invite Member</DialogTitle>
        <DialogDescription>
          Invite a new member to join your organization
        </DialogDescription>
      </DialogHeader>

      <form class="space-y-4" @submit.prevent="onSubmit">
        <FormField v-slot="{ componentField }" name="email">
          <FormItem>
            <FormLabel>Email</FormLabel>
            <FormControl>
              <Input
                placeholder="Member's email"
                autocomplete="email"
                v-bind="componentField"
              />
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
            {{ isSubmitting ? "Inviting..." : "Send Invitation" }}
          </Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>
</template>
