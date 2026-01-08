<template>
  <div class="min-h-screen bg-gray-50 p-8">
    <div class="mx-auto max-w-4xl">
      <div class="mb-8 flex items-center justify-between">
        <h1 class="text-3xl font-bold">Dashboard</h1>
        <button
          class="rounded bg-red-500 px-4 py-2 text-white hover:bg-red-600"
          @click="handleLogout"
        >
          Logout
        </button>
      </div>
      <div class="rounded-lg bg-white p-6 shadow">
        <p class="text-gray-600">Welcome, {{ user?.username }}!</p>
        <p class="mt-2 text-sm text-gray-500">Email: {{ user?.email }}</p>
        <p class="mt-1 text-sm text-gray-500">Role: {{ user?.role }}</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth.store';

const router = useRouter();
const authStore = useAuthStore();
const { user } = storeToRefs(authStore);

async function handleLogout() {
  await authStore.logout();
  await router.push({ name: 'login' });
}
</script>
