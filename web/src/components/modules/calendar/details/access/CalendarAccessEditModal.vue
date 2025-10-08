<script setup lang="ts">
import { watch, computed } from "vue";
import { useForm } from "vee-validate";
import { toTypedSchema } from "@vee-validate/zod";
import * as z from "zod";
import { toast } from "vue-sonner";
import { Loader2 } from "lucide-vue-next";

import CalendarService from "@/services/calendar.service";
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

interface Props {
  open: boolean;
  organizationId: string;
  calendarId: string;
  accessRecord: Contributor | null;
}

interface Emits {
  (e: "update:open", value: boolean): void;
  (e: "success"): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

const formSchema = toTypedSchema(
  z.object({
    role: z.nativeEnum(ContributorRole),
  }),
);

const form = useForm({
  validationSchema: formSchema,
  initialValues: {
    role: ContributorRole.CONTRIBUTOR,
  },
});

const userDisplayName = computed(() => {
  if (!props.accessRecord?.membership?.user) return "";
  const user = props.accessRecord.membership.user;
  return `${user.firstName} ${user.lastName}`;
});

const handleOpenChange = (value: boolean) => {
  emit("update:open", value);
};

const onSubmit = form.handleSubmit(async (values) => {
  if (!props.accessRecord?.membership?.id) {
    toast.error("Invalid access record");
    return;
  }

  try {
    await CalendarService.updateContributorRole(
      props.organizationId,
      props.calendarId,
      props.accessRecord.membership.id,
      values.role,
    );

    toast.success("Access level updated successfully");
    emit("success");
    emit("update:open", false);
  } catch (error: any) {
    console.error("Failed to update access level:", error);
    toast.error(
      error?.message || "Failed to update access level. Please try again.",
    );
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
  () => props.accessRecord,
  (accessRecord) => {
    if (accessRecord?.role) {
      form.setValues({ role: accessRecord.role });
    }
  },
  { immediate: true },
);

watch(
  () => props.open,
  (open) => {
    if (open && props.accessRecord?.role) {
      form.resetForm({
        values: { role: props.accessRecord.role },
      });
    }
  },
  { immediate: true },
);
</script>

<template>
  <Dialog :open="open" @update:open="handleOpenChange">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>Edit Calendar Access</DialogTitle>
        <DialogDescription v-if="accessRecord">
          Update access level for {{ userDisplayName }}
        </DialogDescription>
      </DialogHeader>

      <form v-if="accessRecord" @submit.prevent="onSubmit">
        <div class="space-y-4">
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
                      :value="role"
                      :disabled="role === ContributorRole.CREATOR"
                    >
                      <div class="flex flex-col">
                        <span class="font-medium">{{
                          getRoleLabel(role)
                        }}</span>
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
            <Button type="submit" :disabled="form.isSubmitting.value">
              <Loader2
                v-if="form.isSubmitting.value"
                class="mr-2 h-4 w-4 animate-spin"
              />
              {{ form.isSubmitting.value ? "Updating..." : "Save Changes" }}
            </Button>
          </div>
        </div>
      </form>
    </DialogContent>
  </Dialog>
</template>
