<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, RouterLink } from 'vue-router';
import { FieldDescription } from '@/components/ui/field';

defineProps<{
  mode: 'login' | 'register';
}>();

const route = useRoute();

const registerLink = computed(() => ({
  path: '/auth/register',
  query: route.query.redirect ? { redirect: route.query.redirect } : undefined,
}));

const loginLink = computed(() => ({
  path: '/auth/login',
  query: route.query.redirect ? { redirect: route.query.redirect } : undefined,
}));
</script>

<template>
  <FieldDescription class="px-6 text-center">
    <template v-if="mode === 'login'">
      Don't have an account?
      <RouterLink :to="registerLink" class="hover:text-primary underline underline-offset-4">
        Sign up
      </RouterLink>
    </template>
    <template v-else>
      Already have an account?
      <RouterLink :to="loginLink" class="hover:text-primary underline underline-offset-4">
        Sign in
      </RouterLink>
    </template>
  </FieldDescription>
</template>
