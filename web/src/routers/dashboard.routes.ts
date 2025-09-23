import { RouteRecordRaw } from "vue-router";

import DashboardLayout from "@/layouts/DashboardLayout.vue";
import SelectOrganizationView from "@/views/dashboard/account/SelectOrganizationView.vue";
import ProfileView from "@/views/dashboard/account/ProfileView.vue";
import MembersView from "@/views/dashboard/organizations/MembersView.vue";
import ListCalendarsView from "@/views/dashboard/organizations/calendars/ListCalendarsView.vue";
import CalendarSettings from "@/views/dashboard/organizations/calendars/CalendarSettings.vue";
import GeneralSettingsView from "@/views/dashboard/organizations/settings/GeneralSettingsView.vue";
import NotificationsView from "@/views/dashboard/organizations/notifications/NotificationsView.vue";
import PluginsView from "@/views/dashboard/organizations/plugins/PluginsView.vue";

const dashboardRoutes: RouteRecordRaw = {
  path: "/dashboard",
  name: "Dashboard",
  redirect: "/dashboard/account/organizations",
  component: DashboardLayout,
  meta: { requiresAuth: true },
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
          component: SelectOrganizationView,
        },
        {
          path: "profile",
          name: "Profile",
          meta: { breadcrumb: "Profile" },
          component: ProfileView,
        },
        {
          path: "notifications",
          name: "Notifications",
          meta: { breadcrumb: "Notifications" },
          component: NotificationsView,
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
          component: MembersView,
        },
        {
          path: "settings",
          name: "OrganizationSettings",
          meta: { breadcrumb: "Settings" },
          component: GeneralSettingsView,
        },
        {
          path: "plugins",
          name: "Plugins",
          meta: { breadcrumb: "Plugins" },
          component: PluginsView,
        },
        {
          path: "calendars",
          redirect: { name: "Calendars" },
          meta: { breadcrumb: "Calendars" },
          children: [
            {
              path: "",
              name: "Calendars",
              component: ListCalendarsView,
            },
            {
              path: ":calendarId/:tab?",
              name: "CalendarDetails",
              meta: { breadcrumb: "Details" },
              component: CalendarSettings,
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
