<script setup lang="ts">
import { ref } from "vue";
import { toast } from "vue-sonner";
import { Loader2 } from "lucide-vue-next";

import MembershipService, {
  MembershipRole,
} from "@/services/membership.service.ts";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  TagsInput,
  TagsInputInput,
  TagsInputItem,
  TagsInputItemDelete,
  TagsInputItemText,
} from "@/components/ui/tags-input";

const props = defineProps<{ open: boolean; organizationId: string }>();
const emit = defineEmits<{
  (e: "update:open", value: boolean): void;
  (e: "invited"): void;
}>();

const isSubmitting = ref(false);
const emails = ref<string[]>([]);

function resetForm() {
  emails.value = [];
}

function updateOpen(value: boolean) {
  emit("update:open", value);
  if (!value) {
    resetForm();
  }
}

function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

function updateEmails(
  newEmails: (string | number | bigint | Record<string, any>)[],
) {
  emails.value = newEmails.map((email) =>
    typeof email === "string" ? email : String(email),
  );
}

function convertEmail(value: string): string {
  const trimmed = value.trim();
  if (!isValidEmail(trimmed)) {
    throw new Error(`"${trimmed}" is not a valid email address`);
  }
  return trimmed;
}

function onInvalidEmail(email: string | number | bigint | Record<string, any>) {
  const emailStr = typeof email === "string" ? email : String(email);
  toast.error(`"${emailStr}" is not a valid email address`);
}

function onFormKeyDown(event: KeyboardEvent) {
  if (event.key === "Enter" && event.target !== event.currentTarget) {
    event.preventDefault();
  }
}

async function onSubmit() {
  isSubmitting.value = true;

  if (emails.value.length === 0) {
    toast.error("Please add at least one email address.");
    isSubmitting.value = false;
    return;
  }

  const results = {
    successful: [] as string[],
    failed: [] as { email: string; error: string }[],
  };

  try {
    for (const email of emails.value) {
      try {
        await MembershipService.invite(props.organizationId, {
          email: email.trim(),
          role: MembershipRole.MEMBER,
        });
        results.successful.push(email);
      } catch (error: any) {
        results.failed.push({
          email,
          error: error?.message || "Failed to send invitation",
        });
      }
    }

    if (results.successful.length > 0) {
      const successMessage =
        results.successful.length === 1
          ? `Invitation sent to ${results.successful[0]}.`
          : `Invitations sent to ${results.successful.length} members.`;
      toast.success(successMessage);
    }

    if (results.failed.length > 0) {
      const errorMessage =
        results.failed.length === 1
          ? `Failed to invite ${results.failed[0].email}: ${results.failed[0].error}`
          : `Failed to invite ${results.failed.length} members. Please try again.`;
      toast.error(errorMessage);
    }

    if (results.successful.length > 0) {
      emit("invited");
      resetForm();
      emit("update:open", false);
    }
  } catch (error: any) {
    toast.error(
      error?.message || "Failed to send invitations. Please try again.",
    );
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <Dialog :open="props.open" @update:open="updateOpen">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>Invite Members</DialogTitle>
        <DialogDescription>
          Invite multiple members to join your organization
        </DialogDescription>
      </DialogHeader>

      <form
        class="space-y-4"
        @submit.prevent="onSubmit"
        @keydown="onFormKeyDown"
      >
        <div class="space-y-2">
          <label
            class="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
          >
            Email Addresses
          </label>
          <TagsInput
            :model-value="emails"
            class="w-full"
            :convert-value="convertEmail"
            @update:model-value="updateEmails"
            @invalid="onInvalidEmail"
          >
            <div class="flex gap-2 flex-wrap items-center">
              <TagsInputItem
                v-for="email in emails"
                :key="email"
                :value="email"
              >
                <TagsInputItemText />
                <TagsInputItemDelete />
              </TagsInputItem>
            </div>
            <TagsInputInput
              placeholder="Enter email address and press Enter"
              class="w-full p-0 border-none focus-visible:ring-0 h-auto"
            />
          </TagsInput>
          <p class="text-sm text-muted-foreground">
            Type a valid email address and press Enter to add it to the list
          </p>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <DialogClose as-child>
            <Button type="button" variant="outline"> Cancel </Button>
          </DialogClose>
          <Button type="submit" :disabled="isSubmitting || emails.length === 0">
            <Loader2 v-if="isSubmitting" class="mr-2 h-4 w-4 animate-spin" />
            {{
              isSubmitting
                ? "Sending Invitations..."
                : emails.length === 1
                  ? "Send Invitation"
                  : `Send ${emails.length} Invitations`
            }}
          </Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>
</template>
