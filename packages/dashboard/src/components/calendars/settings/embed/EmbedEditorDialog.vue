<script setup lang="ts">
import { computed, ref, watch, onMounted, onUnmounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { Copy, Check } from 'lucide-vue-next';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { OrgBookingInstanceResponseDto } from '@/types';
import EmbedWidgetSettings from './EmbedWidgetSettings.vue';
import EmbedInlineSettings from './EmbedInlineSettings.vue';
import EmbedPopupSettings from './EmbedPopupSettings.vue';
import EmbedFloatingSettings from './EmbedFloatingSettings.vue';

const { t } = useI18n();

const props = defineProps<{
  open: boolean;
  orgSlug: string;
  calendarSlug: string;
  calendarFormSlug: string;
  bookingInstances: OrgBookingInstanceResponseDto[];
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
}>();

type EmbedType = 'inline' | 'popup' | 'floating' | 'widget';
type DarkMode = 'auto' | 'light' | 'dark';

const embedType = ref<EmbedType>('inline');
const selectedInstanceIndex = ref('0');
const primaryColor = ref('#171717');
const borderRadius = ref('');
const fontFamily = ref('');
const darkMode = ref<DarkMode>('auto');
const hideHeader = ref(false);
const transparent = ref(false);
const locale = ref('auto');
const redirectUrl = ref('');
const widgetButtonText = ref('');
const buttonText = ref('Book Appointment');
const buttonColor = ref('#171717');
const buttonTextColor = ref('#ffffff');
const buttonIcon = ref(true);
const buttonPosition = ref<'bottom-right' | 'bottom-left'>('bottom-right');
const copied = ref(false);

let popupInstance: { open(): void; close(): void; destroy(): void } | null = null;
let sdkLoaded = false;
const popupActive = ref(false);

function destroyPopupInstance() {
  if (popupInstance) {
    try {
      popupInstance.destroy();
    } catch {
      void 0;
    }
    popupInstance = null;
  }
  popupActive.value = false;
  document
    .querySelectorAll('.mpxappointment-fab, .mpxappointment-overlay')
    .forEach((el) => el.remove());
}

function loadSdkScript(url: string): Promise<void> {
  if (sdkLoaded && (window as unknown as Record<string, unknown>).MpxappointmentBooking) {
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${url}"]`);
    if (existing) {
      sdkLoaded = true;
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = url;
    script.onload = () => {
      sdkLoaded = true;
      resolve();
    };
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

async function openGlobalPopup() {
  destroyPopupInstance();
  if (!bookingBaseUrl.value) return;

  await loadSdkScript(embedScriptUrl.value);

  const sdk = (window as unknown as Record<string, unknown>).MpxappointmentBooking as {
    popup(config: Record<string, unknown>): { open(): void; close(): void; destroy(): void };
  };
  if (!sdk) return;

  const config = buildEmbedConfig();
  const instance = sdk.popup(config);
  popupInstance = instance;
  popupActive.value = true;

  (instance as unknown as { on(event: string, cb: () => void): void }).on('closed', () => {
    popupActive.value = false;
  });

  instance.open();
}

function handlePreviewMessage(event: MessageEvent) {
  if (event.data === 'mpxappointment-preview:open-popup') {
    openGlobalPopup();
  }
}

onMounted(() => {
  window.addEventListener('message', handlePreviewMessage);
});

onUnmounted(() => {
  window.removeEventListener('message', handlePreviewMessage);
  destroyPopupInstance();
});

watch(embedType, () => {
  transparent.value = false;
  destroyPopupInstance();
});

watch(
  () => props.open,
  (open) => {
    if (open) {
      embedType.value = 'inline';
      selectedInstanceIndex.value = '0';
      primaryColor.value = '#171717';
      borderRadius.value = '';
      fontFamily.value = '';
      darkMode.value = 'auto';
      hideHeader.value = false;
      transparent.value = false;
      locale.value = 'auto';
      redirectUrl.value = '';
      widgetButtonText.value = '';
      buttonText.value = 'Book Appointment';
      buttonColor.value = '#171717';
      buttonTextColor.value = '#ffffff';
      buttonIcon.value = true;
      buttonPosition.value = 'bottom-right';
      copied.value = false;
    } else {
      destroyPopupInstance();
    }
  },
);

const selectedInstance = computed(
  () => props.bookingInstances[Number(selectedInstanceIndex.value)] ?? null,
);

const bookingBaseUrl = computed(() => {
  if (!selectedInstance.value) return '';
  return selectedInstance.value.baseUrl.replace(/\/+$/, '');
});

const embedScriptUrl = computed(
  () => `${bookingBaseUrl.value}/embed/mpxappointment-booking-embed.js`,
);

const widgetScriptUrl = computed(
  () => `${bookingBaseUrl.value}/embed/mpxappointment-booking-widget.js`,
);

function buildThemeObject(): Record<string, unknown> {
  const theme: Record<string, unknown> = {};
  if (primaryColor.value && primaryColor.value !== '#171717')
    theme.primaryColor = primaryColor.value;
  if (borderRadius.value) theme.borderRadius = borderRadius.value;
  if (fontFamily.value) theme.fontFamily = fontFamily.value;
  if (darkMode.value !== 'auto') theme.darkMode = darkMode.value === 'dark';
  return theme;
}

function buildEmbedConfig(): Record<string, unknown> {
  const config: Record<string, unknown> = {
    org: props.orgSlug,
    calendar: props.calendarSlug,
    form: props.calendarFormSlug,
  };

  const theme = buildThemeObject();
  if (Object.keys(theme).length > 0) config.theme = theme;

  if (hideHeader.value) config.hideHeader = true;
  if (transparent.value) config.transparent = true;
  if (locale.value !== 'auto') config.locale = locale.value;
  if (redirectUrl.value) config.redirectUrl = redirectUrl.value;

  return config;
}

const previewSrcdoc = computed(() => {
  if (!bookingBaseUrl.value) return '';

  if (embedType.value === 'widget') {
    const themeObj: Record<string, unknown> = {};
    if (primaryColor.value && primaryColor.value !== '#171717')
      themeObj.primaryColor = primaryColor.value;
    if (darkMode.value !== 'auto') themeObj.darkMode = darkMode.value === 'dark';
    const themeAttr =
      Object.keys(themeObj).length > 0 ? ` theme='${JSON.stringify(themeObj)}'` : '';
    const btnTextAttr = widgetButtonText.value ? ` button-text="${widgetButtonText.value}"` : '';

    return (
      `<!DOCTYPE html>
<html><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>*{margin:0;padding:0;box-sizing:border-box}body{display:flex;align-items:center;justify-content:center;min-height:100vh;padding:16px}</style>
</head><body>
<script src="${widgetScriptUrl.value}"><` +
      `/script>
<mpxappointment-booking org="${props.orgSlug}" calendar="${props.calendarSlug}" form="${props.calendarFormSlug}"${themeAttr}${btnTextAttr}></mpxappointment-booking>
</body></html>`
    );
  }

  if (embedType.value === 'inline') {
    const config = buildEmbedConfig();
    config.target = '#mpxappointment-booking';
    config.minHeight = '100%';

    return (
      `<!DOCTYPE html>
<html><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>*{margin:0;padding:0;box-sizing:border-box}html,body,#mpxappointment-booking{height:100%;min-height:100%}div.mpxappointment-skeleton{min-height:100vh!important}</style>
</head><body>
<div id="mpxappointment-booking"></div>
<script src="${embedScriptUrl.value}"><` +
      `/script>
<script>MpxappointmentBooking.inline(${JSON.stringify(config)});<` +
      `/script>
</body></html>`
    );
  }

  if (embedType.value === 'popup') {
    const btnStyle = `padding:10px 24px;background:${primaryColor.value};color:#fff;border:none;border-radius:8px;font-size:15px;font-weight:500;cursor:pointer;font-family:ui-sans-serif,system-ui,sans-serif`;

    return `<!DOCTYPE html>
<html><head>
<meta charset="utf-8">
<style>*{margin:0;padding:0;box-sizing:border-box}body{display:flex;align-items:center;justify-content:center;min-height:100vh}</style>
</head><body>
<button style="${btnStyle}" onclick="parent.postMessage('mpxappointment-preview:open-popup','*')">Book Now</button>
</body></html>`;
  }

  const fabBg = buttonColor.value || '#171717';
  const fabFg = buttonTextColor.value || '#ffffff';
  const fabPos = buttonPosition.value === 'bottom-left' ? 'left:16px' : 'right:16px';
  const fabStyle = `position:fixed;bottom:16px;${fabPos};padding:10px 20px;background:${fabBg};color:${fabFg};border:none;border-radius:50px;font-size:14px;font-weight:500;cursor:pointer;font-family:ui-sans-serif,system-ui,sans-serif;box-shadow:0 4px 6px -1px rgb(0 0 0/0.1),0 2px 4px -2px rgb(0 0 0/0.1);display:inline-flex;align-items:center;gap:6px`;
  const calIcon = buttonIcon.value
    ? `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>`
    : '';

  return `<!DOCTYPE html>
<html><head>
<meta charset="utf-8">
<style>*{margin:0;padding:0;box-sizing:border-box}body{min-height:100vh}</style>
</head><body>
<button style="${fabStyle}" onclick="parent.postMessage('mpxappointment-preview:open-popup','*')">${calIcon}<span>${buttonText.value || 'Book Appointment'}</span></button>
</body></html>`;
});

function buildConfigLines(): string[] {
  const lines: string[] = [];
  lines.push(`    org: '${props.orgSlug}',`);
  lines.push(`    calendar: '${props.calendarSlug}',`);
  lines.push(`    form: '${props.calendarFormSlug}',`);

  const themeLines: string[] = [];
  if (primaryColor.value && primaryColor.value !== '#171717') {
    themeLines.push(`      primaryColor: '${primaryColor.value}',`);
  }
  if (borderRadius.value) {
    themeLines.push(`      borderRadius: '${borderRadius.value}',`);
  }
  if (fontFamily.value) {
    themeLines.push(`      fontFamily: '${fontFamily.value}',`);
  }
  if (darkMode.value !== 'auto') {
    themeLines.push(`      darkMode: ${darkMode.value === 'dark'},`);
  }
  if (themeLines.length > 0) {
    lines.push(`    theme: {`);
    lines.push(...themeLines);
    lines.push(`    },`);
  }

  if (hideHeader.value) lines.push(`    hideHeader: true,`);
  if (transparent.value) lines.push(`    transparent: true,`);
  if (locale.value !== 'auto') lines.push(`    locale: '${locale.value}',`);
  if (redirectUrl.value) lines.push(`    redirectUrl: '${redirectUrl.value}',`);

  return lines;
}

const generatedCode = computed(() => {
  const sc = 'script';
  const configLines = buildConfigLines();

  if (embedType.value === 'widget') {
    const attrs: string[] = [];
    attrs.push(`  org="${props.orgSlug}"`);
    attrs.push(`  calendar="${props.calendarSlug}"`);
    attrs.push(`  form="${props.calendarFormSlug}"`);

    const themeObj: Record<string, unknown> = {};
    if (primaryColor.value && primaryColor.value !== '#171717')
      themeObj.primaryColor = primaryColor.value;
    if (darkMode.value !== 'auto') themeObj.darkMode = darkMode.value === 'dark';
    if (Object.keys(themeObj).length > 0) {
      attrs.push(`  theme='${JSON.stringify(themeObj)}'`);
    }
    if (widgetButtonText.value) {
      attrs.push(`  button-text="${widgetButtonText.value}"`);
    }

    return [
      `<${sc} src="${widgetScriptUrl.value}"></${sc}>`,
      '',
      '<mpxappointment-booking',
      ...attrs,
      '></mpxappointment-booking>',
    ].join('\n');
  }

  if (embedType.value === 'inline') {
    return [
      `<${sc} src="${embedScriptUrl.value}"></${sc}>`,
      '',
      '<div id="mpxappointment-booking"></div>',
      `<${sc}>`,
      '  MpxappointmentBooking.inline({',
      `    target: '#mpxappointment-booking',`,
      ...configLines,
      '  });',
      `</${sc}>`,
    ].join('\n');
  }

  if (embedType.value === 'popup') {
    return [
      `<${sc} src="${embedScriptUrl.value}"></${sc}>`,
      '',
      '<button id="book-now-btn">Book Now</button>',
      `<${sc}>`,
      '  MpxappointmentBooking.popup({',
      `    trigger: '#book-now-btn',`,
      ...configLines,
      '  });',
      `</${sc}>`,
    ].join('\n');
  }

  const fabLines: string[] = [];
  if (buttonText.value) fabLines.push(`    buttonText: '${buttonText.value}',`);
  if (buttonColor.value && buttonColor.value !== '#171717') {
    fabLines.push(`    buttonColor: '${buttonColor.value}',`);
  }
  if (buttonTextColor.value && buttonTextColor.value !== '#ffffff') {
    fabLines.push(`    buttonTextColor: '${buttonTextColor.value}',`);
  }
  if (!buttonIcon.value) {
    fabLines.push(`    buttonIcon: false,`);
  }
  if (buttonPosition.value !== 'bottom-right') {
    fabLines.push(`    buttonPosition: '${buttonPosition.value}',`);
  }

  return [
    `<${sc} src="${embedScriptUrl.value}"></${sc}>`,
    '',
    `<${sc}>`,
    '  MpxappointmentBooking.floatingButton({',
    ...configLines,
    ...fabLines,
    '  });',
    `</${sc}>`,
  ].join('\n');
});

async function copyToClipboard() {
  try {
    await navigator.clipboard.writeText(generatedCode.value);
    copied.value = true;
    setTimeout(() => {
      copied.value = false;
    }, 2000);
  } catch {
    void 0;
  }
}

function formatInstanceLabel(instance: OrgBookingInstanceResponseDto): string {
  try {
    return new URL(instance.baseUrl).host;
  } catch {
    return instance.baseUrl;
  }
}
</script>

<template>
  <Dialog
    :open="open"
    @update:open="
      (val: boolean) => {
        if (popupActive && !val) return;
        emit('update:open', val);
      }
    "
  >
    <DialogContent class="flex h-[85vh] flex-col overflow-hidden sm:max-w-6xl">
      <DialogHeader class="flex-shrink-0">
        <DialogTitle>{{ t('calendars.settings.embedDialog.title') }}</DialogTitle>
        <DialogDescription>
          {{ t('calendars.settings.embedDialog.description', { slug: calendarFormSlug }) }}
        </DialogDescription>
      </DialogHeader>

      <div class="grid min-h-0 flex-1 grid-cols-[380px_1fr] gap-6">
        <div class="overflow-y-scroll">
          <div class="space-y-5 pr-2">
            <div
              v-if="bookingInstances.length > 1"
              class="space-y-2"
            >
              <Label>{{ t('calendars.settings.embedDialog.bookingInstance') }}</Label>
              <Select v-model="selectedInstanceIndex">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem
                    v-for="(instance, index) in bookingInstances"
                    :key="index"
                    :value="String(index)"
                  >
                    {{ formatInstanceLabel(instance) }}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Tabs
              v-model="embedType"
              class="w-full"
            >
              <TabsList class="inline-flex w-auto overflow-x-auto">
                <TabsTrigger value="widget">
                  {{ t('calendars.settings.embedDialog.types.widget') }}
                </TabsTrigger>
                <TabsTrigger value="inline">
                  {{ t('calendars.settings.embedDialog.types.inline') }}
                </TabsTrigger>
                <TabsTrigger value="popup">
                  {{ t('calendars.settings.embedDialog.types.popup') }}
                </TabsTrigger>
                <TabsTrigger value="floating">
                  {{ t('calendars.settings.embedDialog.types.floating') }}
                </TabsTrigger>
              </TabsList>

              <TabsContent
                value="widget"
                class="space-y-5 pt-4"
              >
                <EmbedWidgetSettings
                  v-model:primary-color="primaryColor"
                  v-model:dark-mode="darkMode"
                  v-model:widget-button-text="widgetButtonText"
                />
              </TabsContent>

              <TabsContent
                value="inline"
                class="space-y-5 pt-4"
              >
                <EmbedInlineSettings
                  v-model:primary-color="primaryColor"
                  v-model:border-radius="borderRadius"
                  v-model:font-family="fontFamily"
                  v-model:dark-mode="darkMode"
                  v-model:hide-header="hideHeader"
                  v-model:transparent="transparent"
                  v-model:locale="locale"
                  v-model:redirect-url="redirectUrl"
                />
              </TabsContent>

              <TabsContent
                value="popup"
                class="space-y-5 pt-4"
              >
                <EmbedPopupSettings
                  v-model:primary-color="primaryColor"
                  v-model:border-radius="borderRadius"
                  v-model:font-family="fontFamily"
                  v-model:dark-mode="darkMode"
                  v-model:hide-header="hideHeader"
                  v-model:locale="locale"
                  v-model:redirect-url="redirectUrl"
                />
              </TabsContent>

              <TabsContent
                value="floating"
                class="space-y-5 pt-4"
              >
                <EmbedFloatingSettings
                  v-model:primary-color="primaryColor"
                  v-model:border-radius="borderRadius"
                  v-model:font-family="fontFamily"
                  v-model:dark-mode="darkMode"
                  v-model:hide-header="hideHeader"
                  v-model:transparent="transparent"
                  v-model:locale="locale"
                  v-model:redirect-url="redirectUrl"
                  v-model:button-text="buttonText"
                  v-model:button-color="buttonColor"
                  v-model:button-text-color="buttonTextColor"
                  v-model:button-icon="buttonIcon"
                  v-model:button-position="buttonPosition"
                />
              </TabsContent>
            </Tabs>
          </div>
        </div>

        <div class="grid min-h-0 min-w-0 grid-rows-2 gap-4">
          <div class="flex min-h-0 flex-col gap-2">
            <h3 class="flex-shrink-0 text-sm font-medium">
              {{ t('calendars.settings.embedDialog.preview') }}
            </h3>
            <div
              class="min-h-0 flex-1 overflow-hidden rounded-lg border"
              :class="
                transparent
                  ? 'bg-[image:repeating-conic-gradient(#e5e7eb_0%_25%,transparent_0%_50%)] bg-[length:16px_16px]'
                  : 'bg-background'
              "
            >
              <iframe
                v-if="previewSrcdoc && embedType === 'inline'"
                :key="previewSrcdoc"
                :srcdoc="previewSrcdoc"
                sandbox="allow-scripts allow-same-origin allow-popups"
                class="h-full w-full border-none"
                style="zoom: 0.5"
                title="Embed preview"
              />
              <iframe
                v-else-if="previewSrcdoc"
                :key="previewSrcdoc"
                :srcdoc="previewSrcdoc"
                sandbox="allow-scripts allow-same-origin allow-popups"
                class="h-full w-full border-none"
                title="Embed preview"
              />
            </div>
          </div>

          <div class="flex min-h-0 min-w-0 flex-col gap-2">
            <div class="flex flex-shrink-0 items-center justify-between">
              <h3 class="text-sm font-medium">
                {{ t('calendars.settings.embedDialog.code.title') }}
              </h3>
              <Button
                variant="outline"
                size="sm"
                class="gap-2"
                @click="copyToClipboard"
              >
                <Check
                  v-if="copied"
                  class="h-3.5 w-3.5"
                />
                <Copy
                  v-else
                  class="h-3.5 w-3.5"
                />
                {{
                  copied
                    ? t('calendars.settings.embedDialog.code.copied')
                    : t('calendars.settings.embedDialog.code.copy')
                }}
              </Button>
            </div>
            <div class="bg-muted min-h-0 max-w-full flex-1 overflow-auto rounded-lg border p-3">
              <pre class="font-mono text-xs leading-relaxed whitespace-pre">{{
                generatedCode
              }}</pre>
            </div>
          </div>
        </div>
      </div>
    </DialogContent>
  </Dialog>
</template>
