import { RouteRecordRaw } from "vue-router";

const embedRoutes: RouteRecordRaw[] = [
  {
    path: "/embed/:organizationSlug/:calendarSlug",
    name: "EmbedWidget",
    meta: { requiresAuth: false, isExternal: true, appContext: "widget" },
    component: () => import("@widget/Widget.vue"),
    props: (route) => ({
      organizationSlug: route.params.organizationSlug as string,
      calendarSlug: route.params.calendarSlug as string,
      theme: (route.query.theme as string) || "light",
      primaryColor: route.query.color as string,
      buttonText: route.query.buttonText as string,
      description: route.query.description as string,
      enableAnimations: route.query.enableAnimations !== "false",
    }),
  },
];

export default embedRoutes;
