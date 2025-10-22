import { RouteRecordRaw } from "vue-router";

const dashboardRoutes: RouteRecordRaw = {
  path: "/dashboard",
  name: "Dashboard",
  redirect: "/dashboard/account/organizations",
  component: () => import("@/layouts/DashboardLayout.vue"),
  meta: { requiresAuth: true, appContext: "authenticated" },
  children: [
    {
      path: "account",
      name: "Account",
      redirect: { name: "Organizations" },
      meta: { breadcrumb: "Account" },
      children: [
        {
          path: "organizations",
          name: "Organizations",
          meta: { breadcrumb: "Organizations" },
          component: () =>
            import("@/views/dashboard/account/SelectOrganizationView.vue"),
        },
        {
          path: "profile",
          name: "Profile",
          meta: { breadcrumb: "Profile" },
          component: () => import("@/views/dashboard/account/ProfileView.vue"),
        },
        {
          path: "notifications",
          name: "Notifications",
          meta: { breadcrumb: "Notifications" },
          component: () =>
            import(
              "@/views/dashboard/organizations/notifications/NotificationsView.vue"
            ),
        },
      ],
    },
    {
      path: "organization/:orgId",
      name: "Organization",
      redirect: { name: "Members" },
      meta: { breadcrumb: "Organization" },
      children: [
        {
          path: "members",
          name: "Members",
          meta: { breadcrumb: "Members" },
          component: () =>
            import("@/views/dashboard/organizations/MembersView.vue"),
        },
        {
          path: "settings",
          name: "OrganizationSettings",
          meta: { breadcrumb: "Settings" },
          component: () =>
            import(
              "@/views/dashboard/organizations/settings/GeneralSettingsView.vue"
            ),
        },
        {
          path: "plugins",
          name: "Plugins",
          meta: { breadcrumb: "Plugins" },
          component: () =>
            import("@/views/dashboard/organizations/plugins/PluginsView.vue"),
        },
        {
          path: "calendars",
          redirect: { name: "Calendars" },
          meta: { breadcrumb: "Calendars" },
          children: [
            {
              path: "",
              name: "Calendars",
              component: () =>
                import(
                  "@/views/dashboard/organizations/calendars/ListCalendarsView.vue"
                ),
            },
            {
              path: ":calendarId/:tab?",
              name: "CalendarDetails",
              meta: { breadcrumb: "Details" },
              component: () =>
                import(
                  "@/views/dashboard/organizations/calendars/CalendarSettings.vue"
                ),
            },
          ],
        },
        {
          path: "forms",
          name: "Forms",
          meta: { breadcrumb: "Forms" },
          children: [
            {
              path: "",
              name: "FormsLibrary",
              meta: { breadcrumb: "Form Library" },
              component: () =>
                import("@/components/modules/forms/FormsLibrary.vue"),
            },
            {
              path: ":formId",
              name: "FormBuilder",
              meta: { breadcrumb: "Form Builder" },
              component: () =>
                import("@/components/modules/forms/FormBuilder.vue"),
            },
          ],
        },
      ],
    },
  ],
};

export default dashboardRoutes;
