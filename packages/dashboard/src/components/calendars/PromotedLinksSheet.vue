<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { Copy, ExternalLink, FileText } from 'lucide-vue-next';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { calendarFormsApi } from '@/api/calendar-forms.api';
import { useBookingInstances } from '@/composables/useBookingInstances';
import { buildBookingUrl } from '@/utils/booking-url';
import { getApiErrorMessage } from '@/utils/error';
import type {
  CalendarResponseDto,
  OrgBookingInstanceResponseDto,
  PromotedLinkResponseDto,
} from '@/types';

const { t } = useI18n();

const props = defineProps<{
  open: boolean;
  calendar: CalendarResponseDto | null;
  organizationId: string;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
}>();

const organizationIdRef = computed(() => props.organizationId);
const { healthyInstances, fetchInstances } = useBookingInstances(organizationIdRef);

const defaultInstance = computed(() => healthyInstances.value[0] ?? null);
const links = ref<PromotedLinkResponseDto[]>([]);
const isLoading = ref(false);
let latestRequest = 0;

async function load() {
  if (!props.calendar || !props.organizationId) return;
  const request = ++latestRequest;
  links.value = [];
  isLoading.value = true;
  try {
    const [promoted] = await Promise.all([
      calendarFormsApi.findPromoted(props.organizationId, props.calendar.id),
      healthyInstances.value.length ? Promise.resolve() : fetchInstances(),
    ]);
    if (request === latestRequest) links.value = promoted;
  } catch (error) {
    if (request === latestRequest) toast.error(getApiErrorMessage(error));
  } finally {
    if (request === latestRequest) isLoading.value = false;
  }
}

watch(
  () => [props.open, props.calendar?.id] as const,
  ([open]) => {
    if (open) load();
  },
  { immediate: true },
);

function urlFor(link: PromotedLinkResponseDto, instance: OrgBookingInstanceResponseDto) {
  return buildBookingUrl(instance, link.organizationSlug, link.calendarSlug, link.slug);
}

async function copyLink(link: PromotedLinkResponseDto, instance: OrgBookingInstanceResponseDto) {
  try {
    await navigator.clipboard.writeText(urlFor(link, instance));
    toast.success(t('calendars.promotedLinks.linkCopied'));
  } catch {
    toast.error(t('calendars.promotedLinks.copyFailed'));
  }
}

function openLink(link: PromotedLinkResponseDto, instance: OrgBookingInstanceResponseDto) {
  window.open(urlFor(link, instance), '_blank', 'noopener,noreferrer');
}
</script>

<template>
  <Sheet
    :open="props.open"
    @update:open="(value: boolean) => emit('update:open', value)"
  >
    <SheetContent class="w-full overflow-y-auto sm:max-w-lg">
      <SheetHeader>
        <SheetTitle>
          {{ t('calendars.promotedLinks.title', { name: props.calendar?.name ?? '' }) }}
        </SheetTitle>
        <SheetDescription>
          {{ t('calendars.promotedLinks.description') }}
        </SheetDescription>
      </SheetHeader>

      <div class="space-y-3 px-4 pb-4">
        <template v-if="isLoading">
          <Skeleton class="h-16 w-full" />
          <Skeleton class="h-16 w-full" />
        </template>

        <p
          v-else-if="links.length === 0"
          class="text-muted-foreground text-sm"
        >
          {{ t('calendars.promotedLinks.empty') }}
        </p>

        <p
          v-else-if="!defaultInstance"
          class="text-muted-foreground text-sm"
        >
          {{ t('calendars.promotedLinks.noInstances') }}
        </p>

        <template v-else>
          <div
            v-for="link in links"
            :key="link.id"
            class="rounded-md border p-3"
          >
            <div class="flex items-start gap-3">
              <Avatar class="h-8 w-8 shrink-0">
                <AvatarImage :src="link.form.faviconUrl ?? ''" />
                <AvatarFallback class="bg-muted">
                  <FileText class="text-muted-foreground h-4 w-4" />
                </AvatarFallback>
              </Avatar>
              <div class="min-w-0 flex-1">
                <div class="font-medium">
                  {{ link.form.name }}
                </div>
                <div
                  v-if="link.form.description"
                  class="text-muted-foreground text-sm"
                >
                  {{ link.form.description }}
                </div>
              </div>
            </div>

            <div class="mt-3 flex items-center gap-2">
              <code class="bg-muted flex-1 truncate rounded px-2 py-1 text-xs">
                {{ urlFor(link, defaultInstance) }}
              </code>
              <Button
                variant="ghost"
                size="icon"
                class="h-7 w-7 shrink-0"
                :title="t('calendars.promotedLinks.copy')"
                @click="copyLink(link, defaultInstance)"
              >
                <Copy class="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                class="h-7 w-7 shrink-0"
                :title="t('calendars.promotedLinks.open')"
                @click="openLink(link, defaultInstance)"
              >
                <ExternalLink class="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </template>
      </div>
    </SheetContent>
  </Sheet>
</template>
