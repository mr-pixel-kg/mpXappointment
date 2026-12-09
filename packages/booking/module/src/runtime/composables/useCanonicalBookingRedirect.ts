import { navigateTo, useRoute, useRouter, type PublicBookingFormResponseDto } from '#imports';

export function useCanonicalBookingRedirect() {
  const route = useRoute();
  const router = useRouter();

  return (form: PublicBookingFormResponseDto | null | undefined) => {
    if (!form || !route.name) return;

    const canonical: Record<string, string> = {
      orgSlug: form.organization.slug,
      calendarSlug: form.calendar.slug,
      formSlug: form.slug,
    };

    const params = { ...route.params };
    let changed = false;
    for (const [key, slug] of Object.entries(canonical)) {
      if (key in params && params[key] !== slug) {
        params[key] = slug;
        changed = true;
      }
    }
    if (!changed) return;

    const target = router.resolve({
      name: route.name,
      params,
      query: route.query,
      hash: route.hash,
    });
    return navigateTo(target.fullPath, { redirectCode: 301, replace: true });
  };
}
