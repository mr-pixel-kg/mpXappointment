<template>
  <Card
    class="w-full h-full flex flex-col overflow-visible shadow-none"
    :class="{ 'animate-enabled': enableAnimations }"
    :style="cardStyles"
  >
    <CardHeader class="text-center shrink-0 widget-header">
      <div class="flex justify-center mb-4">
        <Avatar class="h-25 w-25 rounded-md" :style="iconStyles">
          <AvatarImage
            v-if="calendar?.icon?.url"
            :src="calendar.icon.url"
            :alt="calendar.name"
            class="rounded-none"
          />
          <AvatarFallback class="rounded-none">
            <Calendar class="h-10 w-10" />
          </AvatarFallback>
        </Avatar>
      </div>

      <CardTitle>{{ calendar?.name || "Loading..." }}</CardTitle>

      <CardDescription v-if="calendar">
        {{ calendar.description || description }}
      </CardDescription>
    </CardHeader>

    <div class="grow" />

    <CardContent class="shrink-0 widget-content">
      <div
        v-if="isLoading"
        class="flex flex-col items-center justify-center py-8 space-y-4"
      >
        <div
          class="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"
        />
        <p class="text-sm text-muted-foreground">Loading...</p>
      </div>

      <template v-else-if="error">
        <Alert variant="destructive">
          <AlertCircle class="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{{ error }}</AlertDescription>
        </Alert>
        <div class="mt-4 flex justify-center">
          <Button variant="outline" @click="$emit('retry')">Try Again</Button>
        </div>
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
    </CardContent>

    <CardFooter class="justify-center shrink-0 widget-footer">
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
    </CardFooter>
  </Card>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { Calendar, ArrowRight, AlertCircle } from "lucide-vue-next";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
  cardBorderRadius?: string;
  borderColor?: string;
  cardBackgroundColor?: string;
  iconBorderRadius?: string;
}

const props = defineProps<Props>();
defineEmits<{
  retry: [];
}>();

const cardStyles = computed(() => {
  const styles: Record<string, string> = {};
  if (props.cardBorderRadius) {
    styles.borderRadius = `${props.cardBorderRadius} !important`;
  }
  if (props.borderColor) {
    styles.borderColor = props.borderColor;
    styles.borderWidth = "1px";
    styles.borderStyle = "solid";
  }
  if (props.cardBackgroundColor) {
    styles.backgroundColor = `${props.cardBackgroundColor} !important`;
  }
  return styles;
});

const iconStyles = computed(() => {
  const styles: Record<string, string> = {};
  if (props.iconBorderRadius) {
    styles.borderRadius = `${props.iconBorderRadius} !important`;
  }
  if (props.borderColor) {
    styles.borderColor = props.borderColor;
    styles.borderWidth = "1px";
    styles.borderStyle = "solid";
  }
  return styles;
});
</script>

<style scoped>
@keyframes fadeSlideUp {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.animate-enabled .widget-header,
.animate-enabled .widget-content,
.animate-enabled .widget-footer {
  opacity: 0;
  will-change: opacity, transform;
  backface-visibility: hidden;
  -webkit-font-smoothing: antialiased;
}

.animate-enabled .widget-header {
  animation: fadeSlideUp 0.6s cubic-bezier(0.4, 0, 0.2, 1) 0.1s forwards;
}

.animate-enabled .widget-content {
  animation: fadeSlideUp 0.6s cubic-bezier(0.4, 0, 0.2, 1) 0.3s forwards;
}

.animate-enabled .widget-footer {
  animation: fadeSlideUp 0.6s cubic-bezier(0.4, 0, 0.2, 1) 0.5s forwards;
}
</style>
