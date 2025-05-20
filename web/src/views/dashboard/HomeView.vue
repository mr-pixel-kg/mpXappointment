<template>
  <Card class="p-6">
    <router-link to="/dashboard/2">test2</router-link>
    <h1 class="text-2xl font-semibold">Welcome mpx dashboard</h1>
    <button
      class="mt-4 bg-red-500 text-white px-4 py-2 rounded"
      @click="reques"
    >
      requ
    </button>
  </Card>
</template>

<script setup>
import { Card } from "@/components/ui/card";
import axios from "@/services/client.ts";

const reques = async () => {
  try {
    await axios.get("/auth/me");
  } catch (error) {
    console.error("request:", error);
  }
};
</script>
