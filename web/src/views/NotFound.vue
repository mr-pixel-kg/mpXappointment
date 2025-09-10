<template>
  <div class="flex items-center justify-center min-h-screen bg-background px-4">
    <Card
      class="max-w-md w-full text-center p-8 shadow-xl border border-border rounded-2xl flex flex-col justify-center"
    >
      <div class="flex h-40 items-center justify-center">
        <img class="h-22 spin" src="@/assets/pixel.png" alt="pixel" />
      </div>
      <h1 class="text-4xl font-bold text-foreground">404</h1>
      <p class="text-muted-foreground text-lg min-h-[70px] flex justify-center">
        {{ message }}
      </p>
      <router-link to="/">
        <Button class="cursor-pointer w-full mt-auto">Go to Homepage</Button>
      </router-link>
    </Card>
  </div>
</template>

<script setup>
import { ref } from "vue";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const messages = [
  "On the 8th day, God said... ‘Nah, not this page.’",
  "Georg hasn’t written the text for this page yet.",
  "This page doesn’t seem to exist anymore... or maybe it never did.",
  "Well, this is awkward...",
  '"Officer, I swear there was a page here just a second ago!"',
  "Looks like Manuel pen tested this page out of existence.",
  "Oh no... Lena Stole this Page.",
  "Aliens might have abducted this one.",
  "You’ve reached the end of the internet. Congrats?",
  "This page is hiding better than your car keys.",
  "Our devs are probably fixing this. Or making coffee.",
  "This page took a day off. Can you blame it?",
  "You broke the internet. Again.",
  "Page not found. But hey, at least you're trying.",
  "If this page were real, it’d be amazing. But it's not.",
  "Like your childhood dreams... this page is gone too.",
  "Some say this page once existed. Nobody really knows.",
];

const message = ref(messages[Math.floor(Math.random() * messages.length)]);
</script>

<style scoped>
.spin {
  animation: spin 10s linear infinite;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
</style>
