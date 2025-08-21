<script setup lang="ts">
import { ExternalLink, ArrowRight } from "lucide-vue-next";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";

function goToFormManager() {
  alert(
    "Form Management will be available in the new system. Please contact your administrator.",
  );
}

function goToFormAssignment() {
  alert(
    "Form Assignment will be available in the new system. Please contact your administrator.",
  );
}
</script>

<template>
  <div class="form-builder-redirect p-6">
    <Alert class="mb-6">
      <ExternalLink class="h-4 w-4" />
      <AlertDescription>
        <strong>Form Builder has been upgraded!</strong>
        We've moved to a new, more powerful form system with better templates
        and validation.
      </AlertDescription>
    </Alert>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Manage Forms</CardTitle>
        </CardHeader>
        <CardContent class="space-y-4">
          <p class="text-gray-600">
            Create, edit, and manage forms for your organization in the new Form
            Library.
          </p>
          <Button class="w-full" @click="goToFormManager">
            Go to Form Library
            <ArrowRight class="w-4 h-4 ml-2" />
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Assign Forms</CardTitle>
        </CardHeader>
        <CardContent class="space-y-4">
          <p class="text-gray-600">
            Assign existing forms to this calendar for the booking process.
          </p>
          <Button variant="outline" class="w-full" @click="goToFormAssignment">
            Assign Form to Calendar
            <ArrowRight class="w-4 h-4 ml-2" />
          </Button>
        </CardContent>
      </Card>
    </div>
  </div>
</template>
