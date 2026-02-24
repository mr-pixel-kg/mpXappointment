<script setup lang="ts">
import { AlertCircle } from 'lucide-vue-next';
import { Button } from '~/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '~/components/ui/card';

const { error } = defineProps<{
  error: {
    statusCode: number;
    statusMessage?: string;
    message?: string;
  };
}>();

function handleClearError() {
  clearError({ redirect: '/' });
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
            {{ error.statusCode === 404 ? 'Page Not Found' : 'Something Went Wrong' }}
          </CardTitle>
          <CardDescription>
            {{
              error.statusCode === 404
                ? 'The page you are looking for does not exist.'
                : error.statusMessage || 'An unexpected error occurred.'
            }}
          </CardDescription>
        </CardHeader>
        <CardContent class="text-center">
          <Button @click="handleClearError">Go Home</Button>
        </CardContent>
      </Card>
    </div>
  </div>
</template>
