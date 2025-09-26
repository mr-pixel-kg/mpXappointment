<template>
  <Dialog :open="inviteStore.showInviteModal" @update:open="handleClose">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>Organization Invitation</DialogTitle>
        <DialogDescription>
          You've been invited to join an organization. Would you like to accept
          this invitation?
        </DialogDescription>
      </DialogHeader>

      <div v-if="loading" class="py-8 text-center">
        <Loader2 class="w-8 h-8 animate-spin mx-auto mb-4" />
        <p class="text-muted-foreground">Loading invitation details...</p>
      </div>

      <div v-else-if="error" class="py-8 text-center">
        <AlertCircle class="w-8 h-8 text-destructive mx-auto mb-4" />
        <p class="text-destructive">{{ error }}</p>
      </div>

      <div v-else class="space-y-4 py-4">
        <div v-if="organizationName" class="rounded-lg border p-4">
          <h4 class="font-semibold mb-2">Organization Details</h4>
          <p class="text-sm text-muted-foreground">
            Organization:
            <span class="text-foreground">{{ organizationName }}</span>
          </p>
        </div>

        <p class="text-sm text-muted-foreground">
          By accepting this invitation, you'll become a member of this
          organization and gain access to its resources.
        </p>
      </div>

      <DialogFooter class="flex gap-2 sm:gap-0">
        <Button variant="outline" :disabled="processing" @click="handleReject">
          Decline
        </Button>
        <Button :disabled="processing || !!error" @click="handleAccept">
          <Loader2 v-if="processing" class="mr-2 h-4 w-4 animate-spin" />
          Accept Invitation
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from "vue";
import { useRouter } from "vue-router";
import { toast } from "vue-sonner";
import { Loader2, AlertCircle } from "lucide-vue-next";

import { useInviteStore } from "@/stores/invite.store";
import { useOrganizationStore } from "@/stores/organization.store";
import MembershipService from "@/services/membership.service";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

const router = useRouter();
const inviteStore = useInviteStore();
const organizationStore = useOrganizationStore();

const loading = ref(false);
const processing = ref(false);
const error = ref<string | null>(null);
const organizationName = ref<string | null>(null);
const organizationId = ref<string | null>(null);

const loadInviteDetails = async () => {
  if (!inviteStore.pendingInvite?.identifier) return;

  loading.value = true;
  error.value = null;

  try {
    const validation = await MembershipService.validateInviteIdentifier(
      inviteStore.pendingInvite.identifier,
    );

    if (!validation.valid) {
      error.value = validation.error || "Invalid invitation";
      if (validation.error?.includes("expired")) {
        setTimeout(() => {
          inviteStore.clearInvite();
        }, 3000);
      }
      return;
    }

    organizationName.value = validation.organizationName || "the organization";
    organizationId.value = validation.organizationId || null;
  } catch (err: any) {
    error.value = err.message || "Failed to validate invitation";
  } finally {
    loading.value = false;
  }
};

const handleAccept = async () => {
  if (!inviteStore.pendingInvite?.identifier || !organizationId.value) {
    error.value = "Invalid invitation";
    return;
  }

  processing.value = true;
  error.value = null;

  try {
    await MembershipService.accept(
      organizationId.value,
      inviteStore.pendingInvite.identifier,
    );

    toast.success("Invitation accepted successfully!");

    await organizationStore.loadOrganizations();

    inviteStore.clearInvite();

    await router.push({
      name: "Members",
      params: { orgId: organizationId.value },
    });
  } catch (err: any) {
    const errorMessage = err.message || "Failed to accept invitation";
    error.value = errorMessage;
    toast.error(errorMessage);

    if (errorMessage.includes("expired") || errorMessage.includes("invalid")) {
      setTimeout(() => {
        inviteStore.clearInvite();
      }, 3000);
    }
  } finally {
    processing.value = false;
  }
};

const handleReject = async () => {
  if (!inviteStore.pendingInvite?.identifier || !organizationId.value) {
    inviteStore.clearInvite();
    toast.info("Invitation declined");
    return;
  }

  processing.value = true;
  error.value = null;

  try {
    await MembershipService.reject(
      organizationId.value,
      inviteStore.pendingInvite.identifier,
    );

    toast.success("Invitation declined successfully!");
    inviteStore.clearInvite();
  } catch (err: any) {
    const errorMessage = err.message || "Failed to decline invitation";
    error.value = errorMessage;
    toast.error(errorMessage);
  } finally {
    processing.value = false;
  }
};

const handleClose = (open: boolean) => {
  if (!open && !processing.value) {
    inviteStore.closeInviteModal();
  }
};

watch(
  () => inviteStore.showInviteModal,
  (newVal) => {
    if (newVal) {
      loadInviteDetails();
    }
  },
);

onMounted(() => {
  if (inviteStore.showInviteModal) {
    loadInviteDetails();
  }
});
</script>
