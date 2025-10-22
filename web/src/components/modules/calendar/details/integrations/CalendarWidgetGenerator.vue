<template>
  <div class="space-y-6">
    <div
      class="rounded-lg bg-gradient-to-r from-purple-500/10 via-purple-500/5 to-transparent p-6 border"
    >
      <div class="space-y-2">
        <h2 class="text-2xl font-bold tracking-tight flex items-center gap-3">
          <div class="p-2 bg-purple-500/10 rounded-lg">
            <Code class="h-6 w-6 text-purple-600 dark:text-purple-400" />
          </div>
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
            <div
              class="relative bg-muted rounded-lg p-4 overflow-auto max-h-[700px]"
            >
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
                <iframe
                  :key="`${widgetUrl}-${previewKey}`"
                  :src="widgetUrl"
                  :width="widgetWidth"
                  :height="widgetHeight"
                  class="mx-auto border-none"
                  frameborder="0"
                  allow="clipboard-write"
                  scrolling="no"
                  loading="lazy"
                  title="Calendar Widget Preview"
                />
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
                @click="copyToClipboard"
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
import { ref, computed, onMounted } from "vue";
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

const dimensionType = ref<"default" | "fixed">("default");
const width = ref(String(RECOMMENDED_WIDTH));
const height = ref(String(RECOMMENDED_HEIGHT));
const theme = ref<"light" | "dark">("light");
const primaryColor = ref(DEFAULT_PRIMARY_COLOR);
const buttonText = ref(DEFAULT_BUTTON_TEXT);
const description = ref(DEFAULT_DESCRIPTION);
const enableAnimations = ref(true);
const copied = ref(false);
const copiedDirectLink = ref(false);
const calendar = ref<Calendar | null>(null);
const organization = ref<Organization | null>(null);
const isLoading = ref(true);
const previewKey = ref(0);
const isRefreshing = ref(false);

const orgSlug = computed(() => organization.value?.slug || "");
const calendarSlug = computed(() => calendar.value?.slug || "");

const widgetUrl = computed(() => {
  if (!orgSlug.value || !calendarSlug.value) return "";

  const baseUrl = window.location.origin;
  const params = new URLSearchParams();

  params.set("theme", theme.value);

  if (primaryColor.value && primaryColor.value !== DEFAULT_PRIMARY_COLOR) {
    params.set("color", primaryColor.value);
  }

  if (buttonText.value && buttonText.value !== DEFAULT_BUTTON_TEXT) {
    params.set("buttonText", buttonText.value);
  }

  if (description.value && description.value !== DEFAULT_DESCRIPTION) {
    params.set("description", description.value);
  }

  if (!enableAnimations.value) {
    params.set("enableAnimations", "false");
  }

  const queryString = params.toString();
  return `${baseUrl}/embed/${orgSlug.value}/${calendarSlug.value}${queryString ? `?${queryString}` : ""}`;
});

const widgetWidth = computed(() => {
  if (dimensionType.value === "default") return `${RECOMMENDED_WIDTH}px`;
  const w = Number(width.value) || RECOMMENDED_WIDTH;
  return `${w}px`;
});

const widgetHeight = computed(() => {
  if (dimensionType.value === "default") return `${RECOMMENDED_HEIGHT}px`;
  const h = Number(height.value) || RECOMMENDED_HEIGHT;
  return `${h}px`;
});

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

async function copyToClipboard(): Promise<void> {
  try {
    await navigator.clipboard.writeText(embedCode.value);
    copied.value = true;

    setTimeout(() => {
      copied.value = false;
    }, 2000);
  } catch (error) {
    console.error("Failed to copy code:", error);
    toast.error("Failed to copy code", {
      description: "Please try selecting and copying manually",
    });
  }
}

async function copyDirectLink(): Promise<void> {
  try {
    await navigator.clipboard.writeText(widgetUrl.value);
    copiedDirectLink.value = true;

    setTimeout(() => {
      copiedDirectLink.value = false;
    }, 2000);
  } catch (error) {
    console.error("Failed to copy direct link:", error);
    toast.error("Failed to copy link", {
      description: "Please try selecting and copying manually",
    });
  }
}

function reloadPreview(): void {
  isRefreshing.value = true;
  previewKey.value++;

  setTimeout(() => {
    isRefreshing.value = false;
  }, 600);
}

onMounted(async () => {
  const orgId = route.params.orgId as string;
  const calendarId = route.params.calendarId as string;

  try {
    const [calendarData, orgData] = await Promise.all([
      CalendarService.getById(orgId, calendarId),
      OrganizationService.getById(orgId),
    ]);

    calendar.value = calendarData;
    organization.value = orgData;
  } catch (error) {
    console.error("Failed to load data:", error);
    toast.error("Failed to load calendar or organization details");
  } finally {
    isLoading.value = false;
  }
});
</script>
