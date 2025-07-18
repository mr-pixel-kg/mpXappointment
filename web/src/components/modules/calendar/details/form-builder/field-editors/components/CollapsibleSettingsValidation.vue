<template>
  <div class="space-y-4">
    <Collapsible class="border overflow-hidden rounded-md">
      <CollapsibleTrigger class="w-full">
        <Button
          variant="ghost"
          class="justify-start rounded-none overflow-hidden w-full"
        >
          <Settings class="w-4 h-4 mr-2" />
          Settings
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent class="p-4 flex-col flex gap-1 border-t">
        <slot name="settings" />
      </CollapsibleContent>
    </Collapsible>

    <Collapsible class="border overflow-hidden rounded-md">
      <CollapsibleTrigger class="w-full">
        <Button
          variant="ghost"
          class="justify-start rounded-none overflow-hidden w-full"
        >
          <Shield class="w-4 h-4 mr-2" />
          Validation
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent class="p-4 flex-col flex gap-1 border-t">
        <slot name="validation" />
      </CollapsibleContent>
    </Collapsible>
  </div>
</template>

<script setup>
import { Settings, Shield } from "lucide-vue-next";

import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from "@/components/ui/collapsible/index.js";
import { Button } from "@/components/ui/button/index.js";
</script>
