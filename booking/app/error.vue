<script setup lang="ts">
import { AlertCircle } from 'lucide-vue-next';
import { Button } from '~/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '~/components/ui/card';

const { t } = useI18n();
const router = useRouter();

useSeoMeta({
  robots: 'noindex, nofollow',
});

const { error } = defineProps<{
  error: {
    statusCode: number;
    statusMessage?: string;
    message?: string;
  };
}>();

function handleClearError() {
  clearError();
  if (window.history.length > 1) {
    router.back();
  }
}
</script>

<template>
  <div class="bg-background text-foreground min-h-svh">
    <div class="container mx-auto flex min-h-svh items-center justify-center px-4 py-8">
      <Card class="w-full max-w-md">
        <CardHeader class="text-center">
          <div
            class="bg-destructive/10 mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full"
          >
            <AlertCircle class="text-destructive h-8 w-8" />
          </div>
          <CardTitle class="text-2xl">
            {{ error.statusCode === 404 ? t('error.pageNotFound') : t('error.somethingWentWrong') }}
          </CardTitle>
          <CardDescription>
            {{
              error.statusCode === 404
                ? t('error.pageNotFoundDescription')
                : error.statusMessage || t('error.genericDescription')
            }}
          </CardDescription>
        </CardHeader>
        <CardContent class="text-center">
          <Button @click="handleClearError">{{ t('error.goBack') }}</Button>
        </CardContent>
      </Card>
    </div>
  </div>
</template>
