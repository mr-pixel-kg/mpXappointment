import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import { setupGuards } from './guards';

declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean;
    guest?: boolean;
    breadcrumb?: { label: string };
  }
}

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: () => import('@/layouts/DashboardLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        name: 'dashboard',
        component: () => import('@/views/dashboard/DashboardHome.vue'),
        meta: { breadcrumb: { label: 'Dashboard' } },
      },
      {
        path: 'settings',
        component: () => import('@/views/dashboard/settings/SettingsLayout.vue'),
        meta: { breadcrumb: { label: 'Settings' } },
        children: [
          {
            path: '',
            redirect: '/settings/profile',
          },
          {
            path: 'profile',
            name: 'settings-profile',
            component: () => import('@/views/dashboard/settings/ProfileView.vue'),
          },
          {
            path: 'avatar',
            name: 'settings-avatar',
            component: () => import('@/views/dashboard/settings/AvatarView.vue'),
          },
          {
            path: 'security',
            name: 'settings-security',
            component: () => import('@/views/dashboard/settings/SecurityView.vue'),
          },
          {
            path: 'sessions',
            name: 'settings-sessions',
            component: () => import('@/views/dashboard/settings/SessionsView.vue'),
          },
          {
            path: 'danger',
            name: 'settings-danger',
            component: () => import('@/views/dashboard/settings/DangerView.vue'),
          },
        ],
      },
    ],
  },
  {
    path: '/auth/login',
    name: 'login',
    component: () => import('@/views/auth/LoginView.vue'),
    meta: { guest: true },
  },
  {
    path: '/auth/register',
    name: 'register',
    component: () => import('@/views/auth/RegisterView.vue'),
    meta: { guest: true },
  },
  {
    path: '/auth/verify',
    name: 'verify',
    component: () => import('@/views/auth/VerifyEmailView.vue'),
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/views/NotFound.vue'),
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

setupGuards(router);

export default router;
