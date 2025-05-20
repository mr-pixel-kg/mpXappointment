<template>
  <Card class="max-w-md mx-auto mt-10">
    <CardContent class="p-6">
      <form @submit.prevent="onSubmit" class="space-y-4">
        <h2 class="text-xl font-semibold">Create Organization</h2>

        <FormField>
          <Label for="name">Name</Label>
          <Input
            id="name"
            v-model="form.name"
            placeholder="Organization Name"
            required
          />
        </FormField>

        <FormField>
          <Label for="description">Description</Label>
          <Textarea
            id="description"
            v-model="form.description"
            placeholder="Brief description (optional)"
          />
        </FormField>

        <Button type="submit" :disabled="loading" class="w-full">
          <template v-if="loading">
            <Loader2 class="animate-spin mr-2 h-4 w-4" />
            Creating...
          </template>
          <template v-else>
            Create Organization
          </template>
        </Button>

        <p v-if="success" class="text-green-600 text-sm">
          Organization created successfully!
        </p>
        <p v-if="error" class="text-red-600 text-sm">
          {{ error }}
        </p>
      </form>
    </CardContent>
  </Card>
</template>

<script setup lang="ts">
import { ref } from "vue"
import { OrganizationService } from "@/services"

import { Card, CardContent } from "@/components/ui/card"
import { FormField } from "@/components/ui/form"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Loader2 } from "lucide-vue-next"

const form = ref({
  name: "",
  description: "",
})

const loading = ref(false)
const success = ref(false)
const error = ref<string | null>(null)

const onSubmit = async () => {
  loading.value = true
  success.value = false
  error.value = null

  try {
    await OrganizationService.createOrganization({
      name: form.value.name,
      description: form.value.description || undefined,
    })
    success.value = true
    form.value.name = ""
    form.value.description = ""
  } catch (err: any) {
    error.value = err?.response?.data?.message || "Something went wrong."
  } finally {
    loading.value = false
  }
}
</script>
