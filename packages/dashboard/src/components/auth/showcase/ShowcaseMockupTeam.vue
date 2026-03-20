<script setup lang="ts">
import { useI18n } from 'vue-i18n';

const { t } = useI18n();

const members = [
  {
    name: 'Anna Schmidt',
    initials: 'AS',
    email: 'anna@company.com',
    roleKey: 'auth.showcase.mockup.team.owner',
    avatarBg: 'bg-amber-600',
    badgeClass: 'border-amber-500/50 bg-amber-500/10 text-amber-600 dark:text-amber-400',
  },
  {
    name: 'Tom Meyer',
    initials: 'TM',
    email: 'tom@company.com',
    roleKey: 'auth.showcase.mockup.team.admin',
    avatarBg: 'bg-blue-600',
    badgeClass: 'border-blue-500/50 bg-blue-500/10 text-blue-600 dark:text-blue-400',
  },
  {
    name: 'Lisa König',
    initials: 'LK',
    email: 'lisa@company.com',
    roleKey: 'auth.showcase.mockup.team.member',
    avatarBg: 'bg-emerald-600',
    badgeClass: 'border-gray-500/50 bg-gray-500/10 text-gray-600 dark:text-gray-400',
  },
  {
    name: 'Max Weber',
    initials: 'MW',
    email: 'max@company.com',
    roleKey: 'auth.showcase.mockup.team.member',
    avatarBg: 'bg-violet-600',
    badgeClass: 'border-gray-500/50 bg-gray-500/10 text-gray-600 dark:text-gray-400',
  },
];
</script>

<template>
  <div class="bg-background pointer-events-none flex h-full flex-col rounded-lg border shadow-sm">
    <div class="flex items-center gap-2 border-b px-3 py-2">
      <div class="flex gap-1.5">
        <div class="bg-destructive/60 size-2.5 rounded-full" />
        <div class="size-2.5 rounded-full bg-yellow-500/60" />
        <div class="size-2.5 rounded-full bg-green-500/60" />
      </div>
      <div class="flex gap-1 text-[10px]">
        <div class="bg-muted text-foreground rounded px-2 py-0.5 font-medium">
          {{ t('auth.showcase.mockup.team.members') }}
        </div>
        <div class="text-muted-foreground px-2 py-0.5">
          {{ t('auth.showcase.mockup.team.invitations') }}
        </div>
      </div>
    </div>

    <div class="flex items-center justify-between border-b px-3 py-2">
      <span class="text-foreground text-[10px] font-medium">
        {{ t('auth.showcase.mockup.team.teamMembers') }}
      </span>
      <div class="bg-primary text-primary-foreground rounded px-2 py-0.5 text-[9px] font-medium">
        {{ t('auth.showcase.mockup.team.invite') }}
      </div>
    </div>

    <div class="flex flex-1 flex-col">
      <div
        v-for="member in members"
        :key="member.name"
        class="flex items-center gap-2 border-b px-3 py-2"
      >
        <div
          class="flex size-6 shrink-0 items-center justify-center rounded-full text-[8px] font-medium text-white"
          :class="member.avatarBg"
        >
          {{ member.initials }}
        </div>
        <div class="min-w-0 flex-1">
          <div class="text-foreground truncate text-[10px] font-medium">
            {{ member.name }}
          </div>
          <div class="text-muted-foreground truncate text-[8px]">
            {{ member.email }}
          </div>
        </div>
        <div
          class="shrink-0 rounded border px-1.5 py-0.5 text-[8px] font-medium"
          :class="member.badgeClass"
        >
          {{ t(member.roleKey) }}
        </div>
      </div>
    </div>

    <div class="text-muted-foreground border-t px-3 py-1.5 text-[8px]">
      {{ t('auth.showcase.mockup.team.showingMembers') }}
    </div>
  </div>
</template>
