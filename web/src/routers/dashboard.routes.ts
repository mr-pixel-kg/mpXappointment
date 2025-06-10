import { RouteRecordRaw } from "vue-router";

import HomeView from "@/views/dashboard/organizations/HomeView.vue";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import MembersView from "@/views/dashboard/organizations/MembersView.vue";
import ProfileView from "@/views/dashboard/account/ProfileView.vue";
import SelectOrganizationView from "@/views/dashboard/account/SelectOrganizationView.vue";
import GeneralSettingsView from "@/views/dashboard/organizations/settings/GeneralSettingsView.vue";
import BillingSettingsView from "@/views/dashboard/organizations/settings/BillingSettingsView.vue";
import SecuritySettingsView from "@/views/dashboard/organizations/settings/SecuritySettingsView.vue";
import TwoFactorAuthentificationView from "@/views/dashboard/account/TwoFactorAuthentificationView.vue";
import ListCalendarsView from "@/views/dashboard/organizations/calendars/ListCalendarsView.vue";
import CalendarDetails from "@/views/dashboard/organizations/calendars/CalendarDetails.vue";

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
      redirect: { name: "Profile" },
      children: [
        {
          path: "organizations",
          name: "Organizations",
          component: SelectOrganizationView,
        },
        {
          path: "2fa",
          name: "2FA",
          component: TwoFactorAuthentificationView,
        },
        {
          path: "profile",
          name: "Profile",
          component: ProfileView,
        },
      ],
    },
    {
      path: "organization/:orgId",
      name: "Organization",
      redirect: { name: "Home" },
      children: [
        {
          path: "calendars",
          children: [
            {
              path: "",
              name: "Calendars",
              component: ListCalendarsView,
            },
            {
              path: ":calendarId",
              children: [
                {
                  path: "details",
                  name: "Details",
                  component: CalendarDetails,
                },
              ],
            },
          ],
        },
        {
          path: "settings",
          name: "Settings",
          redirect: { name: "General" },
          children: [
            {
              path: "general",
              name: "General",
              component: GeneralSettingsView,
            },
            {
              path: "billing",
              name: "Billing",
              component: BillingSettingsView,
            },
            {
              path: "security",
              name: "Security",
              component: SecuritySettingsView,
            },
          ],
        },
        {
          path: "home",
          name: "Home",
          component: HomeView,
        },
        {
          path: "members",
          name: "Members",
          component: MembersView,
        },
      ],
    },
  ],
};

export default dashboardRoutes;
