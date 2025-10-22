import { RouteRecordRaw } from "vue-router";

const embedRoutes: RouteRecordRaw[] = [
  {
    path: "/embed/:organizationSlug/:calendarSlug",
    name: "EmbedWidget",
    meta: { requiresAuth: false, isExternal: true },
    component: () => import("@widget/Widget.vue"),
    props: (route) => ({
      organizationSlug: route.params.organizationSlug as string,
      calendarSlug: route.params.calendarSlug as string,
      theme: (route.query.theme as string) || "light",
      primaryColor: route.query.color as string,
      buttonText: route.query.buttonText as string,
    }),
  },
];

export default embedRoutes;
