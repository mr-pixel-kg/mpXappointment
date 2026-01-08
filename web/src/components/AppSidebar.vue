<script setup lang="ts">
import type { SidebarProps } from '@/components/ui/sidebar';
import { markRaw } from 'vue';
import { Building2, Home } from 'lucide-vue-next';
import NavMain from '@/components/NavMain.vue';
import NavUser from '@/components/NavUser.vue';
import OrganisationSwitcher from '@/components/OrganisationSwitcher.vue';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader } from '@/components/ui/sidebar';

const props = withDefaults(defineProps<SidebarProps>(), {
  variant: 'inset',
  collapsible: 'icon',
});

const organisations = [
  {
    name: 'mpXappointment',
    logo: markRaw(Building2),
    plan: 'Enterprise',
  },
];

const navMain = [
  {
    title: 'Dashboard',
    url: '/',
    icon: Home,
    isActive: true,
  },
];
</script>

<template>
  <Sidebar v-bind="props">
    <SidebarHeader>
      <OrganisationSwitcher :organisations="organisations" />
    </SidebarHeader>
    <SidebarContent>
      <NavMain :items="navMain" />
    </SidebarContent>
    <SidebarFooter>
      <NavUser />
    </SidebarFooter>
  </Sidebar>
</template>
