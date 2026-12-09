import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import { setupGuards } from './guards';

declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean;
    guest?: boolean;
    requiresAdmin?: boolean;
    breadcrumb?: {
      labelKey?: string;
      paramKey?: string;
    };
  }
}

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/layouts/DashboardLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        name: 'dashboard-empty',
        component: () => import('@/views/dashboard/EmptyOrganizationView.vue'),
      },
      {
        path: 'settings',
        name: 'settings',
        redirect: { name: 'settings-profile' },
        component: () => import('@/views/dashboard/settings/SettingsLayout.vue'),
        meta: { breadcrumb: { labelKey: 'navigation.settings' } },
        children: [
          {
            path: 'profile',
            name: 'settings-profile',
            component: () => import('@/views/dashboard/settings/ProfileView.vue'),
            meta: { breadcrumb: { labelKey: 'navigation.profile' } },
          },
          {
            path: 'avatar',
            name: 'settings-avatar',
            component: () => import('@/views/dashboard/settings/AvatarView.vue'),
            meta: { breadcrumb: { labelKey: 'navigation.avatar' } },
          },
          {
            path: 'appearance',
            name: 'settings-appearance',
            component: () => import('@/views/dashboard/settings/AppearanceView.vue'),
            meta: { breadcrumb: { labelKey: 'navigation.appearance' } },
          },
          {
            path: 'security',
            name: 'settings-security',
            component: () => import('@/views/dashboard/settings/SecurityView.vue'),
            meta: { breadcrumb: { labelKey: 'navigation.security' } },
          },
          {
            path: 'sessions',
            name: 'settings-sessions',
            component: () => import('@/views/dashboard/settings/SessionsView.vue'),
            meta: { breadcrumb: { labelKey: 'navigation.sessions' } },
          },
          {
            path: 'danger',
            name: 'settings-danger',
            component: () => import('@/views/dashboard/settings/UserDangerView.vue'),
            meta: { breadcrumb: { labelKey: 'navigation.dangerZone' } },
          },
        ],
      },
      {
        path: 'organizations',
        redirect: '/',
      },
      {
        path: 'organizations/:orgSlug',
        children: [
          {
            path: '',
            name: 'organization-dashboard',
            component: () => import('@/views/dashboard/DashboardHome.vue'),
            meta: { breadcrumb: { labelKey: 'navigation.dashboard' } },
          },
          {
            path: 'calendars',
            name: 'calendars',
            redirect: { name: 'organization-calendars' },
            meta: { breadcrumb: { labelKey: 'calendars.title' } },
            children: [
              {
                path: '',
                name: 'organization-calendars',
                component: () => import('@/views/dashboard/organizations/CalendarsView.vue'),
              },
              {
                path: ':calendarSlug',
                name: 'calendar-settings',
                redirect: (to) => ({
                  name: 'calendar-settings-general',
                  params: { orgSlug: to.params.orgSlug, calendarSlug: to.params.calendarSlug },
                }),
                component: () =>
                  import('@/views/dashboard/organizations/calendars/CalendarSettingsLayout.vue'),
                meta: {
                  breadcrumb: { paramKey: 'calendarSlug' },
                },
                children: [
                  {
                    path: 'general',
                    name: 'calendar-settings-general',
                    component: () =>
                      import(
                        '@/views/dashboard/organizations/calendars/settings/CalendarGeneralView.vue'
                      ),
                  },
                  {
                    path: 'availability',
                    name: 'calendar-settings-availability',
                    component: () =>
                      import(
                        '@/views/dashboard/organizations/calendars/settings/CalendarAvailabilityView.vue'
                      ),
                  },
                  {
                    path: 'members',
                    name: 'calendar-settings-members',
                    component: () =>
                      import(
                        '@/views/dashboard/organizations/calendars/settings/CalendarMembersView.vue'
                      ),
                  },
                  {
                    path: 'forms',
                    name: 'calendar-settings-forms',
                    component: () =>
                      import(
                        '@/views/dashboard/organizations/calendars/settings/CalendarFormsView.vue'
                      ),
                  },
                  {
                    path: 'appointments',
                    name: 'calendar-settings-appointments',
                    component: () =>
                      import(
                        '@/views/dashboard/organizations/calendars/settings/CalendarAppointmentsView.vue'
                      ),
                  },
                  {
                    path: 'plugins',
                    name: 'calendar-settings-plugins',
                    component: () =>
                      import(
                        '@/views/dashboard/organizations/calendars/settings/CalendarPluginsView.vue'
                      ),
                  },
                ],
              },
            ],
          },
          {
            path: 'forms',
            name: 'forms',
            redirect: { name: 'organization-forms' },
            meta: { breadcrumb: { labelKey: 'forms.title' } },
            children: [
              {
                path: '',
                name: 'organization-forms',
                component: () => import('@/views/dashboard/organizations/FormsView.vue'),
              },
              {
                path: ':formSlug',
                name: 'form-settings',
                redirect: (to) => ({
                  name: 'form-settings-general',
                  params: { orgSlug: to.params.orgSlug, formSlug: to.params.formSlug },
                }),
                component: () =>
                  import('@/views/dashboard/organizations/forms/FormSettingsLayout.vue'),
                meta: {
                  breadcrumb: { paramKey: 'formSlug' },
                },
                children: [
                  {
                    path: 'general',
                    name: 'form-settings-general',
                    component: () =>
                      import('@/views/dashboard/organizations/forms/settings/FormGeneralView.vue'),
                  },
                  {
                    path: 'builder',
                    name: 'form-settings-builder',
                    component: () =>
                      import('@/views/dashboard/organizations/forms/settings/FormBuilderView.vue'),
                  },
                  {
                    path: 'members',
                    name: 'form-settings-members',
                    component: () =>
                      import('@/views/dashboard/organizations/forms/settings/FormMembersView.vue'),
                  },
                  {
                    path: 'emails',
                    name: 'form-settings-emails',
                    component: () =>
                      import('@/views/dashboard/organizations/forms/settings/FormEmailsView.vue'),
                  },
                ],
              },
            ],
          },
          {
            path: 'settings',
            name: 'organization-settings',
            redirect: (to) => ({
              name: 'organization-settings-general',
              params: { orgSlug: to.params.orgSlug },
            }),
            component: () =>
              import('@/views/dashboard/organizations/settings/OrganizationSettingsLayout.vue'),
            meta: { breadcrumb: { labelKey: 'organizations.settings.title' } },
            children: [
              {
                path: 'general',
                name: 'organization-settings-general',
                component: () =>
                  import('@/views/dashboard/organizations/settings/OrganizationGeneralView.vue'),
                meta: { breadcrumb: { labelKey: 'organizations.settings.general' } },
              },
              {
                path: 'logo',
                name: 'organization-settings-logo',
                redirect: (to) => ({
                  name: 'organization-settings-general',
                  params: { orgSlug: to.params.orgSlug },
                }),
              },
              {
                path: 'members',
                name: 'organization-settings-members',
                component: () =>
                  import('@/views/dashboard/organizations/settings/OrganizationMembersView.vue'),
                meta: { breadcrumb: { labelKey: 'organizations.settings.members' } },
              },
              {
                path: 'invitations',
                name: 'organization-settings-invitations',
                component: () =>
                  import(
                    '@/views/dashboard/organizations/settings/OrganizationInvitationsView.vue'
                  ),
                meta: { breadcrumb: { labelKey: 'organizations.settings.invitations' } },
              },
              {
                path: 'plugins',
                name: 'organization-settings-plugins',
                component: () =>
                  import('@/views/dashboard/organizations/settings/OrganizationPluginsView.vue'),
                meta: { breadcrumb: { labelKey: 'organizations.settings.plugins' } },
              },
              {
                path: 'api-keys',
                name: 'organization-settings-api-keys',
                component: () =>
                  import('@/views/dashboard/organizations/settings/OrganizationApiKeysView.vue'),
                meta: { breadcrumb: { labelKey: 'organizations.settings.apiKeys' } },
              },
              {
                path: 'tags',
                name: 'organization-settings-tags',
                component: () =>
                  import('@/views/dashboard/organizations/settings/OrganizationTagsView.vue'),
                meta: { breadcrumb: { labelKey: 'organizations.settings.tags' } },
              },
              {
                path: 'data',
                name: 'organization-settings-data',
                component: () =>
                  import('@/views/dashboard/organizations/settings/OrganizationDataView.vue'),
                meta: { breadcrumb: { labelKey: 'organizations.settings.data' } },
              },
              {
                path: 'import',
                name: 'organization-settings-import',
                redirect: (to) => ({
                  name: 'organization-settings-data',
                  params: { orgSlug: to.params.orgSlug },
                }),
              },
              {
                path: 'export',
                name: 'organization-settings-export',
                redirect: (to) => ({
                  name: 'organization-settings-data',
                  params: { orgSlug: to.params.orgSlug },
                }),
              },
              {
                path: 'danger',
                name: 'organization-settings-danger',
                redirect: (to) => ({
                  name: 'organization-settings-general',
                  params: { orgSlug: to.params.orgSlug },
                }),
              },
            ],
          },
        ],
      },
      {
        path: 'admin',
        redirect: { name: 'admin-overview' },
        meta: { requiresAdmin: true, breadcrumb: { labelKey: 'admin.navigation.title' } },
        children: [
          {
            path: 'overview',
            name: 'admin-overview',
            component: () => import('@/views/admin/AdminOverviewView.vue'),
            meta: { requiresAdmin: true, breadcrumb: { labelKey: 'admin.navigation.overview' } },
          },
          {
            path: 'users',
            meta: { requiresAdmin: true, breadcrumb: { labelKey: 'admin.navigation.users' } },
            children: [
              {
                path: '',
                name: 'admin-users',
                component: () => import('@/views/admin/AdminUsersView.vue'),
              },
              {
                path: ':userId',
                name: 'admin-user-detail',
                component: () => import('@/views/admin/AdminUserDetailView.vue'),
                meta: { requiresAdmin: true, breadcrumb: { paramKey: 'userId' } },
              },
            ],
          },
          {
            path: 'organizations',
            meta: {
              requiresAdmin: true,
              breadcrumb: { labelKey: 'admin.navigation.organizations' },
            },
            children: [
              {
                path: '',
                name: 'admin-organizations',
                component: () => import('@/views/admin/AdminOrganizationsView.vue'),
              },
              {
                path: ':organizationId',
                name: 'admin-organization-detail',
                component: () => import('@/views/admin/AdminOrganizationDetailView.vue'),
                meta: { requiresAdmin: true, breadcrumb: { paramKey: 'organizationId' } },
              },
            ],
          },
          {
            path: 'calendars',
            meta: { requiresAdmin: true, breadcrumb: { labelKey: 'admin.navigation.calendars' } },
            children: [
              {
                path: '',
                name: 'admin-calendars',
                component: () => import('@/views/admin/AdminCalendarsView.vue'),
              },
              {
                path: ':organizationId/:calendarId',
                name: 'admin-calendar-detail',
                component: () => import('@/views/admin/AdminCalendarDetailView.vue'),
                meta: { requiresAdmin: true, breadcrumb: { paramKey: 'calendarId' } },
              },
            ],
          },
          {
            path: 'forms',
            meta: { requiresAdmin: true, breadcrumb: { labelKey: 'admin.navigation.forms' } },
            children: [
              {
                path: '',
                name: 'admin-forms',
                component: () => import('@/views/admin/AdminFormsView.vue'),
              },
              {
                path: ':organizationId/:formId',
                name: 'admin-form-detail',
                component: () => import('@/views/admin/AdminFormDetailView.vue'),
                meta: { requiresAdmin: true, breadcrumb: { paramKey: 'formId' } },
              },
            ],
          },
          {
            path: 'audit',
            meta: { requiresAdmin: true, breadcrumb: { labelKey: 'admin.navigation.auditLogs' } },
            children: [
              {
                path: '',
                name: 'admin-audit',
                component: () => import('@/views/admin/AdminAuditView.vue'),
              },
              {
                path: ':auditLogId',
                name: 'admin-audit-detail',
                component: () => import('@/views/admin/AdminAuditDetailView.vue'),
                meta: { requiresAdmin: true, breadcrumb: { paramKey: 'auditLogId' } },
              },
            ],
          },
          {
            path: 'storage',
            name: 'admin-storage',
            component: () => import('@/views/admin/AdminStorageView.vue'),
            meta: {
              requiresAdmin: true,
              breadcrumb: { labelKey: 'admin.navigation.storage' },
            },
          },
          {
            path: 'booking-registry',
            meta: {
              requiresAdmin: true,
              breadcrumb: { labelKey: 'admin.navigation.bookingRegistry' },
            },
            children: [
              {
                path: '',
                name: 'admin-booking-registry',
                component: () => import('@/views/admin/AdminBookingRegistryView.vue'),
              },
              {
                path: ':instanceId',
                name: 'admin-booking-registry-detail',
                component: () => import('@/views/admin/AdminBookingRegistryDetailView.vue'),
                meta: { requiresAdmin: true, breadcrumb: { paramKey: 'instanceId' } },
              },
            ],
          },
        ],
      },
    ],
  },
  {
    path: '/oauth/callback',
    name: 'oauth-callback',
    component: () => import('@/views/OAuthCallbackView.vue'),
    meta: { public: true },
  },
  {
    path: '/auth',
    component: () => import('@/layouts/AuthLayout.vue'),
    children: [
      {
        path: 'login',
        name: 'login',
        component: () => import('@/views/auth/LoginView.vue'),
        meta: { guest: true },
      },
      {
        path: 'register',
        name: 'register',
        component: () => import('@/views/auth/RegisterView.vue'),
        meta: { guest: true },
      },
      {
        path: 'forgot-password',
        name: 'forgot-password',
        component: () => import('@/views/auth/ForgotPasswordView.vue'),
        meta: { guest: true },
      },
      {
        path: 'reset-password',
        name: 'reset-password',
        component: () => import('@/views/auth/ResetPasswordView.vue'),
        meta: { guest: true },
      },
      {
        path: 'verify',
        name: 'verify',
        component: () => import('@/views/auth/VerifyEmailView.vue'),
      },
    ],
  },
  {
    path: '/invitations/accept',
    name: 'invitation-accept',
    component: () => import('@/views/invitations/InvitationAcceptView.vue'),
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
