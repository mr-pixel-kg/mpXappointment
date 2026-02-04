<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle2, XCircle, Loader2 } from 'lucide-vue-next';

const route = useRoute();
const { t } = useI18n();

const status = ref<'loading' | 'success' | 'error'>('loading');
const accountEmail = ref<string>();
const errorMessage = ref<string>();

const isSuccess = computed(() => status.value === 'success');
const isError = computed(() => status.value === 'error');

function notifyOpener(result: {
  type: 'oauth-callback';
  success: boolean;
  email?: string;
  error?: string;
  errorDescription?: string;
}) {
  if (window.opener && !window.opener.closed) {
    window.opener.postMessage(result, window.location.origin);
  }
}

function closeWindow() {
  window.close();
}

onMounted(() => {
  const success = route.query.success === 'true';
  const email = route.query.email as string | undefined;
  const error = route.query.error as string | undefined;
  const errorDescription = route.query.error_description as string | undefined;

  if (success) {
    status.value = 'success';
    accountEmail.value = email;

    notifyOpener({
      type: 'oauth-callback',
      success: true,
      email,
    });

    setTimeout(() => window.close(), 300);
  } else if (error) {
    status.value = 'error';
    errorMessage.value = errorDescription || error;

    notifyOpener({
      type: 'oauth-callback',
      success: false,
      error,
      errorDescription,
    });
  } else {
    status.value = 'error';
    errorMessage.value = t('plugins.oauth.invalidCallback');
  }
});
</script>

<template>
  <div class="bg-muted/40 flex min-h-screen items-center justify-center p-4">
    <Card class="w-full max-w-md">
      <CardHeader class="text-center">
        <div
          class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full"
          :class="{
            'bg-green-100 dark:bg-green-900/30': isSuccess,
            'bg-red-100 dark:bg-red-900/30': isError,
            'bg-muted': status === 'loading',
          }"
        >
          <CheckCircle2 v-if="isSuccess" class="h-8 w-8 text-green-600 dark:text-green-400" />
          <XCircle v-else-if="isError" class="h-8 w-8 text-red-600 dark:text-red-400" />
          <Loader2 v-else class="text-muted-foreground h-8 w-8 animate-spin" />
        </div>
        <CardTitle>
          <span v-if="status === 'loading'">{{ t('plugins.oauth.processing') }}</span>
          <span v-else-if="isSuccess">{{ t('plugins.oauth.successTitle') }}</span>
          <span v-else>{{ t('plugins.oauth.errorTitle') }}</span>
        </CardTitle>
      </CardHeader>

      <CardContent class="space-y-4 text-center">
        <template v-if="isSuccess">
          <p class="text-muted-foreground">
            {{ t('plugins.oauth.connectedAs', { email: accountEmail || 'Unknown' }) }}
          </p>
          <p class="text-muted-foreground text-sm">
            {{ t('plugins.oauth.closingWindow') }}
          </p>
          <Button variant="outline" size="sm" class="mt-2" @click="closeWindow">
            {{ t('plugins.oauth.closeNow') }}
          </Button>
        </template>

        <template v-else-if="isError">
          <p class="text-muted-foreground">
            {{ errorMessage }}
          </p>
          <Button variant="outline" @click="closeWindow">
            {{ t('common.actions.close') }}
          </Button>
        </template>

        <template v-else>
          <p class="text-muted-foreground">
            {{ t('common.status.processing') }}
          </p>
        </template>
      </CardContent>
    </Card>
  </div>
</template>
