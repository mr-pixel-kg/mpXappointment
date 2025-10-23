<template>
  <Card
    class="w-full h-full flex py-0 overflow-visible shadow-none"
    :class="{ 'animate-enabled': enableAnimations }"
  >
    <div class="flex w-full h-full p-6 gap-8">
      <div class="flex items-center justify-center h-full widget-left">
        <div class="flex h-full w-full aspect-square">
          <Avatar
            class="icon-avatar w-full h-full max-h-none max-w-none rounded-md"
          >
            <AvatarImage
              v-if="calendar?.icon?.url"
              :src="calendar.icon.url"
              :alt="calendar.name"
              class="rounded-none object-cover w-full h-full"
            />
            <AvatarFallback class="rounded-none w-full h-full">
              <Calendar class="h-16 w-16" />
            </AvatarFallback>
          </Avatar>
        </div>
      </div>

      <div class="flex flex-col justify-between flex-1 min-w-0 widget-right">
        <div class="widget-header mb-4">
          <CardTitle class="text-xl mb-2">
            {{ calendar?.name || "Loading..." }}
          </CardTitle>
          <CardDescription v-if="calendar">
            {{ calendar.description || description }}
          </CardDescription>
        </div>

        <div class="grow" />

        <div class="widget-content mb-4">
          <div v-if="isLoading" class="flex items-center gap-3 py-8">
            <div
              class="h-6 w-6 animate-spin rounded-full border-4 border-primary border-t-transparent"
            />
            <p class="text-sm text-muted-foreground">Loading...</p>
          </div>

          <template v-else-if="error">
            <Alert variant="destructive" class="mb-3">
              <AlertCircle class="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{{ error }}</AlertDescription>
            </Alert>
            <Button variant="outline" @click="$emit('retry')">Try Again</Button>
          </template>

          <Button
            v-else-if="calendar"
            :as-child="true"
            class="w-full"
            :style="primaryColor && { backgroundColor: primaryColor }"
          >
            <a :href="bookingUrl" target="_blank" rel="noopener noreferrer">
              {{ buttonText || "Book Now" }}
              <ArrowRight class="ml-2 h-4 w-4" />
            </a>
          </Button>
        </div>

        <div class="widget-footer">
          <p class="text-xs text-muted-foreground">
            Powered by
            <a
              href="https://www.mpxappointment.app"
              target="_blank"
              rel="noopener noreferrer"
              class="underline hover:text-primary"
            >
              mpXappointment
            </a>
          </p>
        </div>
      </div>
    </div>
  </Card>
</template>

<script setup lang="ts">
import { Calendar, ArrowRight, AlertCircle } from "lucide-vue-next";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { CalendarInfo } from "../types";

interface Props {
  calendar: CalendarInfo | null;
  isLoading: boolean;
  error: string | null;
  bookingUrl: string;
  primaryColor?: string;
  buttonText?: string;
  description?: string;
  enableAnimations?: boolean;
}

defineProps<Props>();
defineEmits<{
  retry: [];
}>();
</script>

<style scoped>
.icon-avatar > * {
  width: 100%;
  height: 100%;
}

@keyframes fadeSlideX {
  from {
    opacity: 0;
    transform: var(--slide-from);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

@keyframes fadeSlideUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.animate-enabled .widget-left,
.animate-enabled .widget-header,
.animate-enabled .widget-content,
.animate-enabled .widget-footer {
  opacity: 0;
  will-change: opacity, transform;
  backface-visibility: hidden;
  -webkit-font-smoothing: antialiased;
}

.animate-enabled .widget-left {
  --slide-from: translateX(-30px);
  animation: fadeSlideX 0.6s cubic-bezier(0.4, 0, 0.2, 1) 0.1s forwards;
}

.animate-enabled .widget-header {
  --slide-from: translateX(30px);
  animation: fadeSlideX 0.6s cubic-bezier(0.4, 0, 0.2, 1) 0.2s forwards;
}

.animate-enabled .widget-content {
  animation: fadeSlideUp 0.6s cubic-bezier(0.4, 0, 0.2, 1) 0.35s forwards;
}

.animate-enabled .widget-footer {
  animation: fadeSlideUp 0.6s cubic-bezier(0.4, 0, 0.2, 1) 0.5s forwards;
}
</style>
