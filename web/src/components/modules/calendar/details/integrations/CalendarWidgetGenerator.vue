<template>
  <div class="space-y-6">
    <div
      class="rounded-lg bg-gradient-to-r from-purple-500/10 via-purple-500/5 to-transparent p-6 border"
    >
      <div class="space-y-2">
        <h2 class="text-2xl font-bold tracking-tight flex items-center gap-3">
          <span class="p-2 bg-purple-500/10 rounded-lg">
            <Code class="h-6 w-6 text-purple-600 dark:text-purple-400" />
          </span>
          Widget Embed Code
        </h2>
        <p class="text-muted-foreground max-w-2xl">
          Generate a customizable iframe code snippet to embed this calendar on
          your website. Visitors can book appointments directly from your site.
        </p>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <CardTitle class="flex items-center gap-2">
            <Settings class="h-5 w-5" />
            Widget Settings
          </CardTitle>
          <CardDescription>
            Customize the appearance and behavior of your embedded calendar
          </CardDescription>
        </CardHeader>
        <CardContent class="space-y-6">
          <div class="space-y-3">
            <Label class="text-base font-semibold">Dimensions</Label>
            <div class="space-y-3">
              <div class="flex items-center gap-3">
                <Label for="dimension-type" class="min-w-[60px]">Type</Label>
                <Select v-model="dimensionType">
                  <SelectTrigger id="dimension-type">
                    <SelectValue placeholder="Select dimension type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default">
                      Default (Recommended)
                    </SelectItem>
                    <SelectItem value="fixed">Custom Size</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div
                v-if="dimensionType === 'fixed'"
                class="space-y-3 pl-3 border-l-2 border-muted"
              >
                <div class="flex items-center gap-3">
                  <Label for="width" class="min-w-[60px]">Width</Label>
                  <Input
                    id="width"
                    v-model="width"
                    type="number"
                    :placeholder="String(RECOMMENDED_WIDTH)"
                  />
                  <span class="text-sm text-muted-foreground">px</span>
                </div>
                <div class="flex items-center gap-3">
                  <Label for="height" class="min-w-[60px]">Height</Label>
                  <Input
                    id="height"
                    v-model="height"
                    type="number"
                    :placeholder="String(RECOMMENDED_HEIGHT)"
                  />
                  <span class="text-sm text-muted-foreground">px</span>
                </div>
              </div>
            </div>
          </div>

          <Separator />

          <div class="space-y-3">
            <Label class="text-base font-semibold">Theme</Label>
            <div class="grid grid-cols-2 gap-3">
              <Button
                :variant="theme === 'light' ? 'default' : 'outline'"
                class="flex flex-col items-center gap-2 h-auto py-3"
                @click="theme = 'light'"
              >
                <Sun class="h-5 w-5" />
                <span class="text-xs">Light</span>
              </Button>
              <Button
                :variant="theme === 'dark' ? 'default' : 'outline'"
                class="flex flex-col items-center gap-2 h-auto py-3"
                @click="theme = 'dark'"
              >
                <Moon class="h-5 w-5" />
                <span class="text-xs">Dark</span>
              </Button>
            </div>
          </div>

          <Separator />

          <div class="space-y-3">
            <Label for="primary-color" class="text-base font-semibold">
              Primary Color
            </Label>
            <div class="flex items-center gap-3">
              <Input
                id="primary-color"
                v-model="primaryColor"
                type="color"
                class="w-20 h-10 cursor-pointer"
              />
              <Input
                v-model="primaryColor"
                :placeholder="DEFAULT_PRIMARY_COLOR"
                class="flex-1 font-mono"
              />
            </div>
            <p class="text-xs text-muted-foreground">
              Color for the "Book Now" button
            </p>
          </div>

          <Separator />

          <div class="space-y-3">
            <Label for="button-text" class="text-base font-semibold">
              Button Text
            </Label>
            <Input
              id="button-text"
              v-model="buttonText"
              :placeholder="DEFAULT_BUTTON_TEXT"
              maxlength="50"
            />
            <p class="text-xs text-muted-foreground">
              Customize the call-to-action button text
            </p>
          </div>

          <Separator />

          <div class="space-y-3">
            <Label for="description" class="text-base font-semibold">
              Description
            </Label>
            <Input
              id="description"
              v-model="description"
              :placeholder="DEFAULT_DESCRIPTION"
              maxlength="100"
            />
            <p class="text-xs text-muted-foreground">
              Customize the description text shown in the widget
            </p>
          </div>

          <Separator />

          <div class="space-y-3">
            <div class="flex items-center justify-between">
              <div class="space-y-1">
                <Label for="enable-animations" class="text-base font-semibold">
                  Enable Animations
                </Label>
                <p class="text-xs text-muted-foreground">
                  Show smooth intro animation when widget loads
                </p>
              </div>
              <Switch
                id="enable-animations"
                :model-value="enableAnimations"
                @update:model-value="(value) => (enableAnimations = value)"
              />
            </div>
          </div>

          <Separator />

          <div class="space-y-3">
            <Label class="text-base font-semibold">Advanced Styling</Label>
            <p class="text-xs text-muted-foreground">
              Customize the widget's appearance with advanced styling options
            </p>
          </div>

          <div class="space-y-3">
            <Label for="card-border-radius" class="text-base font-semibold">
              Card Border Radius
            </Label>
            <Input
              id="card-border-radius"
              v-model="cardBorderRadius"
              placeholder="e.g., 8px, 1rem"
            />
            <p class="text-xs text-muted-foreground">
              Border radius for the main card (leave empty for default)
            </p>
          </div>

          <div class="space-y-3">
            <Label for="border-color" class="text-base font-semibold">
              Border Color
            </Label>
            <div class="flex items-center gap-3">
              <Input
                id="border-color"
                v-model="borderColor"
                type="color"
                class="w-20 h-10 cursor-pointer"
              />
              <Input
                v-model="borderColor"
                placeholder="#000000"
                class="flex-1 font-mono"
              />
            </div>
            <p class="text-xs text-muted-foreground">
              Border color for card and icon (leave empty for no border)
            </p>
          </div>

          <div class="space-y-3">
            <Label for="card-bg-color" class="text-base font-semibold">
              Card Background Color
            </Label>
            <div class="flex items-center gap-3">
              <Input
                id="card-bg-color"
                v-model="cardBackgroundColor"
                type="color"
                class="w-20 h-10 cursor-pointer"
              />
              <Input
                v-model="cardBackgroundColor"
                placeholder="#ffffff"
                class="flex-1 font-mono"
              />
            </div>
            <p class="text-xs text-muted-foreground">
              Background color for the card (leave empty for default)
            </p>
          </div>

          <div class="space-y-3">
            <Label for="icon-border-radius" class="text-base font-semibold">
              Icon Border Radius
            </Label>
            <Input
              id="icon-border-radius"
              v-model="iconBorderRadius"
              placeholder="e.g., 4px, 0.5rem"
            />
            <p class="text-xs text-muted-foreground">
              Border radius for the calendar icon (leave empty for default)
            </p>
          </div>
        </CardContent>
      </Card>

      <div class="space-y-6">
        <Card>
          <CardHeader>
            <div class="flex items-start justify-between">
              <div class="flex-1">
                <CardTitle class="flex items-center gap-2">
                  <Monitor class="h-5 w-5" />
                  Live Preview
                </CardTitle>
                <CardDescription>
                  See how your widget will appear on external sites
                </CardDescription>
              </div>
              <Button
                size="icon"
                variant="ghost"
                class="h-8 w-8 -mt-1"
                :disabled="isLoading || !orgSlug || !calendarSlug"
                @click="reloadPreview"
              >
                <RefreshCw
                  class="h-4 w-4"
                  :class="{ 'animate-spin': isRefreshing }"
                />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div class="relative bg-muted rounded-lg p-4 overflow-hidden">
              <Skeleton v-if="isLoading" class="w-full h-[500px]" />

              <Alert
                v-else-if="!orgSlug || !calendarSlug"
                variant="destructive"
              >
                <AlertCircle class="h-4 w-4" />
                <AlertTitle>Missing Data</AlertTitle>
                <AlertDescription>
                  Unable to generate widget preview. Calendar or organization
                  information is incomplete.
                </AlertDescription>
              </Alert>

              <template v-else>
                <div class="flex flex-col items-center justify-center">
                  <div
                    class="relative rounded-lg p-3"
                    :style="previewContainerStyle"
                  >
                    <div class="relative w-full h-full overflow-hidden rounded">
                      <iframe
                        :key="`${widgetUrl}-${previewKey}`"
                        :src="widgetUrl"
                        :width="widgetWidth"
                        :height="widgetHeight"
                        :class="[
                          'border-0 block',
                          { 'pointer-events-none': isResizing },
                        ]"
                        :style="previewIframeStyle"
                        frameborder="0"
                        allow="clipboard-write"
                        scrolling="no"
                        loading="lazy"
                        title="Calendar Widget Preview"
                      />
                    </div>

                    <div
                      class="absolute left-1/2 top-0.5 -translate-x-1/2 w-10 h-1.5 bg-white rounded-sm shadow-sm cursor-ns-resize z-20"
                      @mousedown="startResize('n', $event)"
                    />
                    <div
                      class="absolute left-1/2 bottom-0.5 -translate-x-1/2 w-10 h-1.5 bg-white rounded-sm shadow-sm cursor-ns-resize z-20"
                      @mousedown="startResize('s', $event)"
                    />
                    <div
                      class="absolute top-1/2 right-0.5 -translate-y-1/2 w-1.5 h-10 bg-white rounded-sm shadow-sm cursor-ew-resize z-20"
                      @mousedown="startResize('e', $event)"
                    />
                    <div
                      class="absolute top-1/2 left-0.5 -translate-y-1/2 w-1.5 h-10 bg-white rounded-xs shadow-sm cursor-ew-resize z-20"
                      @mousedown="startResize('w', $event)"
                    />
                    <div
                      class="absolute top-0.5 right-0.5 w-2.5 h-2.5 bg-white rounded-xs shadow-sm cursor-nesw-resize z-20"
                      @mousedown="startResize('ne', $event)"
                    />
                    <div
                      class="absolute top-0.5 left-0.5 w-2.5 h-2.5 bg-white rounded-xs shadow-sm cursor-nwse-resize z-20"
                      @mousedown="startResize('nw', $event)"
                    />
                    <div
                      class="absolute bottom-0.5 right-0.5 w-2.5 h-2.5 bg-white rounded-xs shadow-sm cursor-nwse-resize z-20"
                      @mousedown="startResize('se', $event)"
                    />
                    <div
                      class="absolute bottom-0.5 left-0.5 w-2.5 h-2.5 bg-white rounded-xs shadow-sm cursor-nesw-resize z-20"
                      @mousedown="startResize('sw', $event)"
                    />
                  </div>
                  <div
                    class="text-center mt-3 flex items-center justify-center gap-2"
                  >
                    <div
                      class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 text-xs font-medium"
                    >
                      <Maximize2 class="h-3 w-3" />
                      <span>{{ widgetWidth }} × {{ widgetHeight }}</span>
                    </div>
                    <div
                      v-if="dimensionType === 'default'"
                      class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-xs font-medium"
                    >
                      Recommended
                    </div>
                    <div
                      v-if="previewScale < 1"
                      class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-700 dark:text-blue-400 text-xs font-medium"
                    >
                      {{ Math.round(previewScale * 100) }}% scale
                    </div>
                  </div>
                </div>
              </template>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div class="flex items-center justify-between">
              <div>
                <CardTitle class="flex items-center gap-2">
                  <Code class="h-5 w-5" />
                  Embed Code
                </CardTitle>
                <CardDescription>
                  Copy and paste this code into your website
                </CardDescription>
              </div>
              <Button
                size="sm"
                variant="outline"
                class="gap-2"
                :disabled="isLoading || !orgSlug || !calendarSlug"
                @click="copyEmbedCode"
              >
                <Copy v-if="!copied" class="h-4 w-4" />
                <Check v-else class="h-4 w-4 text-green-600" />
                {{ copied ? "Copied!" : "Copy" }}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div
              class="relative bg-slate-950 dark:bg-slate-900 rounded-lg p-4 overflow-x-auto"
            >
              <pre
                class="text-sm text-slate-50 font-mono leading-relaxed"
              ><code>{{ embedCode }}</code></pre>
            </div>

            <div class="mt-4 space-y-2">
              <Label class="text-sm font-medium">Direct Link</Label>
              <div class="flex items-center gap-2">
                <Input :value="widgetUrl" readonly class="font-mono text-xs" />
                <Button
                  size="icon"
                  variant="outline"
                  class="h-10"
                  :disabled="isLoading || !orgSlug || !calendarSlug"
                  @click="copyDirectLink"
                >
                  <Copy v-if="!copiedDirectLink" class="h-4 w-4" />
                  <Check v-else class="h-4 w-4 text-green-600" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>

    <Card>
      <CardHeader>
        <CardTitle class="flex items-center gap-2">
          <BookOpen class="h-5 w-5" />
          Quick Start Guide
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div class="space-y-4">
          <div class="flex gap-4">
            <div
              class="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-sm"
            >
              1
            </div>
            <div>
              <h4 class="font-semibold mb-1">Customize Your Widget</h4>
              <p class="text-sm text-muted-foreground">
                Use the settings panel to adjust dimensions, theme, colors, and
                button text to match your website's design
              </p>
            </div>
          </div>
          <div class="flex gap-4">
            <div
              class="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-sm"
            >
              2
            </div>
            <div>
              <h4 class="font-semibold mb-1">Copy the Embed Code</h4>
              <p class="text-sm text-muted-foreground">
                Click the "Copy" button to copy the iframe code to your
                clipboard
              </p>
            </div>
          </div>
          <div class="flex gap-4">
            <div
              class="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-sm"
            >
              3
            </div>
            <div>
              <h4 class="font-semibold mb-1">Add to Your Website</h4>
              <p class="text-sm text-muted-foreground">
                Paste the code into your HTML where you want the calendar to
                appear. The widget will automatically load with your custom
                settings
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, type Ref } from "vue";
import { toast } from "vue-sonner";
import { useRoute } from "vue-router";
import {
  Code,
  Copy,
  Check,
  Settings,
  Monitor,
  Sun,
  Moon,
  BookOpen,
  AlertCircle,
  Maximize2,
  RefreshCw,
} from "lucide-vue-next";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import CalendarService, { Calendar } from "@/services/calendar.service";
import OrganizationService, {
  Organization,
} from "@/services/organization.service";

const route = useRoute();

const RECOMMENDED_WIDTH = 320;
const RECOMMENDED_HEIGHT = 360;
const DEFAULT_PRIMARY_COLOR = "#10b981";
const DEFAULT_BUTTON_TEXT = "Book Now";
const DEFAULT_DESCRIPTION = "Schedule your appointment with us";
const MAX_PREVIEW_WIDTH = 450;
const MAX_PREVIEW_HEIGHT = 650;
const MIN_WIDGET_SIZE = 200;
const MAX_WIDGET_WIDTH = 1200;
const MAX_WIDGET_HEIGHT = 800;
const COPY_TIMEOUT = 2000;
const REFRESH_TIMEOUT = 600;

const RESIZE_CURSORS: Record<string, string> = {
  n: "ns-resize",
  s: "ns-resize",
  e: "ew-resize",
  w: "ew-resize",
  ne: "nesw-resize",
  nw: "nwse-resize",
  se: "nwse-resize",
  sw: "nesw-resize",
};

const dimensionType = ref<"default" | "fixed">("default");
const width = ref(RECOMMENDED_WIDTH.toString());
const height = ref(RECOMMENDED_HEIGHT.toString());
const theme = ref<"light" | "dark">("light");
const primaryColor = ref(DEFAULT_PRIMARY_COLOR);
const buttonText = ref(DEFAULT_BUTTON_TEXT);
const description = ref(DEFAULT_DESCRIPTION);
const enableAnimations = ref(true);
const cardBorderRadius = ref("");
const borderColor = ref("");
const cardBackgroundColor = ref("");
const iconBorderRadius = ref("");
const copied = ref(false);
const copiedDirectLink = ref(false);
const calendar = ref<Calendar | null>(null);
const organization = ref<Organization | null>(null);
const isLoading = ref(true);
const previewKey = ref(0);
const isRefreshing = ref(false);
const isResizing = ref(false);
const resizeDirection = ref("");
const startX = ref(0);
const startY = ref(0);
const startWidth = ref(0);
const startHeight = ref(0);

const orgSlug = computed(() => organization.value?.slug || "");
const calendarSlug = computed(() => calendar.value?.slug || "");

const widgetUrl = computed(() => {
  if (!orgSlug.value || !calendarSlug.value) return "";

  const params = new URLSearchParams();
  params.set("theme", theme.value);

  if (primaryColor.value !== DEFAULT_PRIMARY_COLOR) {
    params.set("color", primaryColor.value);
  }
  if (buttonText.value !== DEFAULT_BUTTON_TEXT) {
    params.set("buttonText", buttonText.value);
  }
  if (description.value !== DEFAULT_DESCRIPTION) {
    params.set("description", description.value);
  }
  if (!enableAnimations.value) {
    params.set("enableAnimations", "false");
  }
  if (cardBorderRadius.value) {
    params.set("cardBorderRadius", cardBorderRadius.value);
  }
  if (borderColor.value) {
    params.set("borderColor", borderColor.value);
  }
  if (cardBackgroundColor.value) {
    params.set("cardBackgroundColor", cardBackgroundColor.value);
  }
  if (iconBorderRadius.value) {
    params.set("iconBorderRadius", iconBorderRadius.value);
  }

  const queryString = params.toString();
  return `${window.location.origin}/embed/${orgSlug.value}/${calendarSlug.value}${queryString ? `?${queryString}` : ""}`;
});

const widgetWidth = computed(() => {
  const w =
    dimensionType.value === "default"
      ? RECOMMENDED_WIDTH
      : Number(width.value) || RECOMMENDED_WIDTH;
  return `${w}px`;
});

const widgetHeight = computed(() => {
  const h =
    dimensionType.value === "default"
      ? RECOMMENDED_HEIGHT
      : Number(height.value) || RECOMMENDED_HEIGHT;
  return `${h}px`;
});

const widgetDimensions = computed(() => ({
  width: parseInt(widgetWidth.value),
  height: parseInt(widgetHeight.value),
}));

const previewScale = computed(() => {
  const { width: actualWidth, height: actualHeight } = widgetDimensions.value;
  const widthScale = MAX_PREVIEW_WIDTH / actualWidth;
  const heightScale = MAX_PREVIEW_HEIGHT / actualHeight;
  return Math.min(widthScale, heightScale, 1);
});

const previewContainerStyle = computed(() => ({
  width: `${widgetDimensions.value.width * previewScale.value + 24}px`,
  height: `${widgetDimensions.value.height * previewScale.value + 24}px`,
}));

const previewIframeStyle = computed(() => ({
  transform: `scale(${previewScale.value})`,
  transformOrigin: "top left",
}));

const embedCode = computed(() => {
  if (!widgetUrl.value) return "";
  return `<iframe
  src="${widgetUrl.value}"
  width="${widgetWidth.value}"
  height="${widgetHeight.value}"
  frameborder="0"
  scrolling="no"
  style="border: none; margin: 0 auto; display: block;"
  allow="clipboard-write"
  loading="lazy"
  title="Calendar Booking Widget"
></iframe>`;
});

async function copyToClipboard(text: string, successRef: Ref<boolean>) {
  try {
    await navigator.clipboard.writeText(text);
    successRef.value = true;
    setTimeout(() => (successRef.value = false), COPY_TIMEOUT);
  } catch {
    toast.error("Failed to copy", {
      description: "Please try selecting and copying manually",
    });
  }
}

function copyEmbedCode() {
  copyToClipboard(embedCode.value, copied);
}

function copyDirectLink() {
  copyToClipboard(widgetUrl.value, copiedDirectLink);
}

function reloadPreview() {
  isRefreshing.value = true;
  previewKey.value++;
  setTimeout(() => (isRefreshing.value = false), REFRESH_TIMEOUT);
}

function startResize(direction: string, event: MouseEvent) {
  event.preventDefault();
  dimensionType.value = "fixed";
  isResizing.value = true;
  resizeDirection.value = direction;
  startX.value = event.clientX;
  startY.value = event.clientY;
  startWidth.value = Number(width.value) || RECOMMENDED_WIDTH;
  startHeight.value = Number(height.value) || RECOMMENDED_HEIGHT;

  document.addEventListener("mousemove", handleResize);
  document.addEventListener("mouseup", stopResize);
  document.body.style.userSelect = "none";
  document.body.style.cursor = RESIZE_CURSORS[direction] || "default";
}

function handleResize(event: MouseEvent) {
  if (!isResizing.value) return;

  const scale = previewScale.value;
  const direction = resizeDirection.value;
  const deltaX = ((event.clientX - startX.value) / scale) * 2;
  const deltaY = (event.clientY - startY.value) / scale;

  let newWidth = startWidth.value;
  let newHeight = startHeight.value;

  if (direction.includes("e")) newWidth += deltaX;
  if (direction.includes("w")) newWidth -= deltaX;
  if (direction.includes("s")) newHeight += deltaY;
  if (direction.includes("n")) newHeight -= deltaY;

  width.value = Math.round(
    Math.max(MIN_WIDGET_SIZE, Math.min(MAX_WIDGET_WIDTH, newWidth)),
  ).toString();
  height.value = Math.round(
    Math.max(MIN_WIDGET_SIZE, Math.min(MAX_WIDGET_HEIGHT, newHeight)),
  ).toString();
}

function stopResize() {
  isResizing.value = false;
  resizeDirection.value = "";
  document.removeEventListener("mousemove", handleResize);
  document.removeEventListener("mouseup", stopResize);
  document.body.style.userSelect = "";
  document.body.style.cursor = "";
}

onMounted(async () => {
  const { orgId, calendarId } = route.params as {
    orgId: string;
    calendarId: string;
  };

  try {
    const [calendarData, orgData] = await Promise.all([
      CalendarService.getById(orgId, calendarId),
      OrganizationService.getById(orgId),
    ]);
    calendar.value = calendarData;
    organization.value = orgData;
  } catch {
    toast.error("Failed to load calendar or organization details");
  } finally {
    isLoading.value = false;
  }
});
</script>
