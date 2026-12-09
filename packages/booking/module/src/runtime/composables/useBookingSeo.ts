import { computed, watch, type Ref } from 'vue';
import {
  useI18n,
  useRuntimeConfig,
  useSeoMeta,
  useHead,
  useSchemaOrg,
  defineOrganization,
  defineWebPage,
  defineOgImage,
  type PublicBookingFormResponseDto,
} from '#imports';

export function useBookingSeo(options: {
  formData: Ref<PublicBookingFormResponseDto | null>;
  orgSlug: string;
  calendarSlug: string;
  formSlug: string;
}) {
  const { t } = useI18n();
  const runtimeConfig = useRuntimeConfig();
  const { formData, orgSlug, calendarSlug, formSlug } = options;
  const configuredOrgSlug = runtimeConfig.public.organizationSlug as string;
  const siteName = runtimeConfig.public.siteName as string;

  const canonicalUrl = configuredOrgSlug
    ? `${runtimeConfig.public.siteUrl}/${calendarSlug}/${formSlug}`
    : `${runtimeConfig.public.siteUrl}/${orgSlug}/${calendarSlug}/${formSlug}`;

  function resolveBrowserTitle(): string {
    const data = formData.value;
    if (!data?.form.browserTitle) return data?.calendar.name ?? t('publicBooking.title');

    return data.form.browserTitle
      .replace(/\{calendarName\}/g, data.calendar.name ?? '')
      .replace(/\{formName\}/g, data.form.name ?? '')
      .replace(/\{organizationName\}/g, '');
  }

  function resolveMetaDescription(): string {
    const data = formData.value;
    if (data?.calendar.description) return data.calendar.description;
    if (data?.calendar.name) {
      return t('publicBooking.seo.descriptionWithContext', {
        calendarName: data.calendar.name,
        formName: data.form.name ?? '',
      });
    }
    return t('publicBooking.seo.description');
  }

  useSeoMeta({
    title: () => resolveBrowserTitle(),
    description: () => resolveMetaDescription(),
    ogTitle: () => resolveBrowserTitle(),
    ogDescription: () => resolveMetaDescription(),
    ogUrl: canonicalUrl,
    ogType: 'website',
    twitterCard: 'summary_large_image',
    twitterTitle: () => resolveBrowserTitle(),
    twitterDescription: () => resolveMetaDescription(),
  });

  useHead({
    titleTemplate: (title) => {
      if (!title || !siteName || title === siteName) return title || siteName || '';
      return `${title} | ${siteName}`;
    },
    link: computed(() => {
      const url = formData.value?.form.faviconUrl;
      return [
        { rel: 'canonical' as const, href: canonicalUrl },
        ...(url
          ? [
              {
                rel: 'icon' as const,
                type: 'image/png',
                sizes: '32x32',
                href: url,
                key: 'favicon',
              },
            ]
          : []),
      ];
    }),
  });

  watch(
    formData,
    (data) => {
      if (!data) return;

      useSchemaOrg([
        defineOrganization({
          name: data.calendar.name,
          url: `${runtimeConfig.public.siteUrl}/${orgSlug}`,
          ...(data.calendar.avatarUrl && {
            logo: data.calendar.avatarUrl,
            image: data.calendar.avatarUrl,
          }),
        }),
        defineWebPage({
          name: resolveBrowserTitle(),
          description: resolveMetaDescription(),
          url: canonicalUrl,
        }),
      ]);

      useHead({
        script: [
          {
            type: 'application/ld+json',
            innerHTML: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'Service',
              name: data.form.name ?? data.calendar.name,
              description: data.calendar.description ?? resolveMetaDescription(),
              provider: {
                '@type': 'Organization',
                name: data.calendar.name,
                ...(data.calendar.avatarUrl && {
                  logo: data.calendar.avatarUrl,
                }),
              },
              url: canonicalUrl,
              potentialAction: {
                '@type': 'ReserveAction',
                target: canonicalUrl,
                name: data.form.name ?? t('publicBooking.title'),
              },
            }),
          },
        ],
      });

      defineOgImage('Booking', {
        title: data.calendar.name,
        description: data.calendar.description ?? undefined,
        formName: data.form.name,
      });
    },
    { immediate: true },
  );
}
