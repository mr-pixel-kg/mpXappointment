<script setup lang="ts">
import { ref, watch, onMounted } from "vue";
import { useRoute } from "vue-router";
import { useForm } from "vee-validate";
import { toTypedSchema } from "@vee-validate/zod";
import * as z from "zod";
import { toast } from "vue-sonner";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { OrganizationService } from "@/services";
import router from "@/routers";

const route = useRoute();
const logo = ref("");
const placeholders = ref({
  name: "",
  website: "",
  color: "",
  description: "",
});

const formSchema = toTypedSchema(
  z.object({
    name: z.string().min(1, "Organization name is required"),
    website: z.string().url("Invalid website URL").optional().or(z.literal("")),
    description: z.string().optional(),
    color: z.string().optional(),
  }),
);

const form = useForm({ validationSchema: formSchema });
const { handleSubmit, isSubmitting, resetForm, setValues } = form;

async function fetchOrganization(orgId: string) {
  try {
    const org = await OrganizationService.getOrganization(orgId);
    logo.value = org.pfp?.url || "";
    placeholders.value = {
      name: org.name || "",
      color: org.color || "#00000",
      website: org.website || "",
      description: org.description || "",
    };

    setValues({
      name: org.name || "",
      website: org.website || "",
      color: org.color || "#00000",
      description: org.description || "",
    });
  } catch (error) {
    toast.error("Failed to load organization.");
    console.error(error);
  }
}

const onSubmit = handleSubmit(async (values) => {
  try {
    const payload = Object.fromEntries(
      Object.entries(values).filter(([_, v]) => v !== ""),
    );

    const updated = await OrganizationService.updateOrganization(
      route.params.orgId as string,
      payload,
    );
    toast.success("Organization updated successfully!");
    resetForm({ values });
    router.go(0);
    console.log(updated);
  } catch (error) {
    toast.error("Failed to update organization.");
    console.error(error);
  }
});

async function handleLogoChange(event: Event) {
  const file = (event.target as HTMLInputElement)?.files?.[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = () => {
      logo.value = reader.result as string;
    };
    reader.readAsDataURL(file);

    try {
      await OrganizationService.updateOrganizationProfilePicture(
        route.params.orgId as string,
        file,
      );
      router.go(0);
      toast.success("Logo updated!");
    } catch (error) {
      toast.error("Failed to upload logo.");
      console.error(error);
    }
  }
}

onMounted(() => {
  if (route.params.orgId) {
    fetchOrganization(route.params.orgId as string);
  }
});

watch(
  () => route.params.orgId,
  (newOrgId, oldOrgId) => {
    if (newOrgId && newOrgId !== oldOrgId) {
      fetchOrganization(newOrgId as string);
    }
  },
);
</script>

<template>
  <div class="w-full max-w-2xl mx-auto p-4">
    <Card>
      <CardHeader>
        <CardTitle class="text-2xl">Organization Settings</CardTitle>
        <CardDescription
          >Update general information about your organization.</CardDescription
        >
      </CardHeader>

      <form @submit="onSubmit">
        <CardContent class="grid gap-6">
          <div class="flex flex-col items-center gap-2">
            <label for="logo-input" class="cursor-pointer">
              <Avatar class="h-40 w-40 border-1 rounded-lg">
                <AvatarImage
                  class="object-cover object-center"
                  :src="logo"
                  alt="Organization Logo"
                />
                <AvatarFallback class="rounded-lg text-4xl">{{
                  placeholders.name.substring(0, 2).toUpperCase()
                }}</AvatarFallback>
              </Avatar>
              <span class="text-xs text-gray-500 mt-1">
                Click to change organization logo
              </span>
              <input
                id="logo-input"
                type="file"
                accept="image/*"
                class="hidden"
                @change="handleLogoChange"
              />
            </label>
          </div>

          <FormField v-slot="{ componentField }" name="name">
            <FormItem>
              <FormLabel>Organization Name</FormLabel>
              <FormControl>
                <Input
                  type="text"
                  v-bind="componentField"
                  :placeholder="placeholders.name"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField v-slot="{ componentField }" name="website">
            <FormItem>
              <FormLabel>Website</FormLabel>
              <FormControl>
                <Input
                  type="url"
                  v-bind="componentField"
                  :placeholder="placeholders.website"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField v-slot="{ componentField }" name="description">
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Input
                  type="text"
                  v-bind="componentField"
                  :placeholder="placeholders.description"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField v-slot="{ value, componentField }" name="color">
            <FormItem>
              <FormLabel>Color</FormLabel>
              <FormControl>
                <input
                  type="color"
                  class="h-10 w-20 rounded-md border px-2"
                  :value="value"
                  v-bind="componentField"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>
        </CardContent>

        <CardFooter>
          <Button type="submit" class="w-full mt-10" :disabled="isSubmitting">
            {{ isSubmitting ? "Saving..." : "Save Settings" }}
          </Button>
        </CardFooter>
      </form>
    </Card>
  </div>
</template>
