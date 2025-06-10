<script setup lang="ts">
import { watch } from "vue";
import { useForm } from "vee-validate";
import { toTypedSchema } from "@vee-validate/zod";
import * as z from "zod";
import { toast } from "vue-sonner";
import { Loader2 } from "lucide-vue-next";

import { CalendarService } from "@/services";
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
import { CalendarAccessLevel } from "@/services/calendar.service.ts";

interface Props {
  open: boolean;
  organizationId: string;
  calendarId: string;
  accessRecord: CalendarService.CalendarAccess | null;
}

interface Emits {
  (e: "update:open", value: boolean): void;
  (e: "success"): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

const formSchema = toTypedSchema(
  z.object({
    accessLevel: z.enum(["read", "write"]),
  }),
);

const form = useForm({
  validationSchema: formSchema,
  initialValues: {
    accessLevel: "read" as CalendarService.CalendarAccessLevel,
  },
});

const handleOpenChange = (value: boolean) => {
  emit("update:open", value);
};

const onSubmit = form.handleSubmit(async (values) => {
  if (!props.accessRecord) return;

  try {
    await CalendarService.editCalendarAccess(
      props.organizationId,
      props.calendarId,
      props.accessRecord.member.user.id,
      values.accessLevel as CalendarAccessLevel,
    );

    toast.success("Access level updated successfully");
    emit("success");
    emit("update:open", false);
  } catch (error: any) {
    toast.error(
      error?.response?.data?.message ||
        "Failed to update access level. Please try again.",
    );
  }
});

watch(
  () => props.accessRecord,
  (accessRecord) => {
    if (accessRecord) {
      form.setValues({ accessLevel: accessRecord.accessLevel });
    }
  },
  { immediate: true },
);

watch(
  () => props.open,
  (open) => {
    if (open && props.accessRecord) {
      form.resetForm({
        values: { accessLevel: props.accessRecord.accessLevel },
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
          Update access level for {{ accessRecord.member.user.firstName }}
          {{ accessRecord.member.user.lastName }}
        </DialogDescription>
      </DialogHeader>

      <form v-if="accessRecord" @submit.prevent="onSubmit">
        <div class="space-y-4">
          <FormField v-slot="{ componentField }" name="accessLevel">
            <FormItem>
              <FormLabel>Access Level</FormLabel>
              <FormControl>
                <Select v-bind="componentField">
                  <SelectTrigger>
                    <SelectValue placeholder="Select access level" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="read">
                      <div class="flex flex-col">
                        <span class="font-medium">Read </span>
                        <span class="text-sm text-muted-foreground"
                          >View calendar and events</span
                        >
                      </div>
                    </SelectItem>
                    <SelectItem value="write">
                      <div class="flex flex-col">
                        <span class="font-medium">Write </span>
                        <span class="text-sm text-muted-foreground"
                          >Create and edit events</span
                        >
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
