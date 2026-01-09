<script setup lang="ts">
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AvatarForm } from '@/components/settings';
import { useSettings } from '@/composables/useSettings';

const { user, userInitials, avatarLoading, handleAvatarUpload, handleAvatarDelete } = useSettings();
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>Avatar</CardTitle>
      <CardDescription> Upload a new avatar or remove your current one. </CardDescription>
    </CardHeader>
    <CardContent>
      <AvatarForm
        :current-avatar="user?.avatar"
        :user-initials="userInitials"
        :is-loading="avatarLoading"
        @upload="handleAvatarUpload"
        @delete="handleAvatarDelete"
      />
    </CardContent>
  </Card>
</template>
