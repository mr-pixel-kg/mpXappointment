<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, RouterLink } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { FieldDescription } from '@/components/ui/field';

defineProps<{
  mode: 'login' | 'register' | 'forgotPassword';
}>();

const { t } = useI18n();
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
      {{ t('auth.login.noAccount') }}
      <RouterLink
        :to="registerLink"
        class="hover:text-primary underline underline-offset-4"
      >
        {{ t('auth.login.signUp') }}
      </RouterLink>
    </template>
    <template v-else-if="mode === 'register'">
      {{ t('auth.register.hasAccount') }}
      <RouterLink
        :to="loginLink"
        class="hover:text-primary underline underline-offset-4"
      >
        {{ t('auth.register.signIn') }}
      </RouterLink>
    </template>
    <template v-else-if="mode === 'forgotPassword'">
      {{ t('auth.forgotPassword.rememberPassword') }}
      <br>
      <RouterLink
        :to="loginLink"
        class="hover:text-primary underline underline-offset-4"
      >
        {{ t('auth.forgotPassword.backToLogin') }}
      </RouterLink>
    </template>
  </FieldDescription>
</template>
