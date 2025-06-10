<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { useForm } from "vee-validate";
import { toTypedSchema } from "@vee-validate/zod";
import * as z from "zod";
import { toast } from "vue-sonner";
import { Loader2 } from "lucide-vue-next";

import { CalendarService, MemberService } from "@/services";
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
  existingAccess: CalendarService.CalendarAccess[];
}

interface Emits {
  (e: "update:open", value: boolean): void;
  (e: "success"): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

const members = ref<MemberService.Member[]>([]);
const isLoadingMembers = ref(false);

const formSchema = toTypedSchema(
  z.object({
    userId: z.string().min(1, "Please select a member"),
    accessLevel: z.enum(["read", "write"]),
  }),
);

const { handleSubmit, isSubmitting, resetForm } = useForm({
  validationSchema: formSchema,
  initialValues: {
    userId: "",
    accessLevel: "read",
  },
});

const availableMembers = computed(() => {
  const existingIds = new Set(
    props.existingAccess.map((a) => a.member.user.id),
  );
  return members.value.filter((m) => m.isActive && !existingIds.has(m.user.id));
});

const fetchMembers = async () => {
  if (!props.organizationId) return;
  isLoadingMembers.value = true;
  try {
    members.value = await MemberService.fetchMembers(props.organizationId);
  } catch {
    toast.error("Failed to load members");
  } finally {
    isLoadingMembers.value = false;
  }
};

const handleOpenChange = (value: boolean) => {
  emit("update:open", value);
  if (!value) resetForm();
};

const onSubmit = handleSubmit(async (values) => {
  try {
    await CalendarService.grantCalendarAccess(
      props.organizationId,
      props.calendarId,
      values.userId,
      values.accessLevel,
    );

    const selected = members.value.find((m) => m.user.id === values.userId);
    toast.success(
      `Access granted to ${selected?.user.firstName} ${selected?.user.lastName}`,
    );
    emit("success");
    emit("update:open", false);
  } catch (err: any) {
    toast.error(err?.response?.data?.message || "Failed to grant access");
  }
});

watch(
  () => props.open,
  (isOpen) => isOpen && fetchMembers(),
);
</script>

<template>
  <Dialog :open="open" @update:open="handleOpenChange">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>Grant Calendar Access</DialogTitle>
        <DialogDescription
          >Give a member access to this calendar</DialogDescription
        >
      </DialogHeader>

      <form class="space-y-4" @submit.prevent="onSubmit">
        <FormField v-slot="{ componentField }" name="userId">
          <FormItem>
            <FormLabel>Member</FormLabel>
            <FormControl>
              <Select v-bind="componentField">
                <SelectTrigger>
                  <SelectValue placeholder="Select a member" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem
                    v-for="member in availableMembers"
                    :key="member.id"
                    :value="member.user.id"
                  >
                    {{ member.user.firstName }} {{ member.user.lastName }}
                    <span class="text-muted-foreground ml-1"
                      >({{ member.user.email }})</span
                    >
                  </SelectItem>
                </SelectContent>
              </Select>
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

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
                      <span class="font-medium">Read</span>
                      <span class="text-sm text-muted-foreground"
                        >View calendar and events</span
                      >
                    </div>
                  </SelectItem>
                  <SelectItem value="write">
                    <div class="flex flex-col">
                      <span class="font-medium">Write</span>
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
            >Cancel</Button
          >
          <Button type="submit" :disabled="isSubmitting || isLoadingMembers">
            <Loader2 v-if="isSubmitting" class="mr-2 h-4 w-4 animate-spin" />
            {{ isSubmitting ? "Granting..." : "Grant Access" }}
          </Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>
</template>
