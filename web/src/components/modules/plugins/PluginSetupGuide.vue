<template>
  <Dialog :open="open" @update:open="$emit('close')">
    <DialogContent class="max-w-4xl max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle class="flex items-center gap-2">
          <BookOpen class="h-5 w-5" />
          {{ formatPluginName(pluginName) }} Setup Guide
        </DialogTitle>
        <DialogDescription>
          Step-by-step instructions for configuring
          {{ formatPluginName(pluginName) }}
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle class="flex items-center gap-2">
              <Info class="h-5 w-5" />
              Plugin Overview
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div class="space-y-4">
              <div v-if="pluginInfo">
                <p class="text-sm text-muted-foreground mb-3">
                  {{ getPluginDescription(pluginName) }}
                </p>
                <div class="flex flex-wrap gap-2">
                  <Badge
                    v-for="feature in pluginInfo.supportedFeatures"
                    :key="feature"
                    variant="outline"
                    class="text-xs"
                  >
                    {{ formatFeatureName(feature) }}
                  </Badge>
                </div>
              </div>
              <div v-else>
                <p class="text-sm text-muted-foreground">
                  {{ getPluginDescription(pluginName) }}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle class="flex items-center gap-2">
              <CheckSquare class="h-5 w-5" />
              Prerequisites
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div class="space-y-3">
              <div
                v-for="(prereq, index) in getPrerequisites(pluginName)"
                :key="index"
                class="flex items-start gap-3"
              >
                <div class="flex-shrink-0 mt-0.5">
                  <div
                    class="w-5 h-5 rounded-full border-2 border-primary flex items-center justify-center"
                  >
                    <span class="text-xs font-medium">{{ index + 1 }}</span>
                  </div>
                </div>
                <div>
                  <p class="font-medium text-sm">{{ prereq.title }}</p>
                  <p class="text-sm text-muted-foreground">
                    {{ prereq.description }}
                  </p>
                  <div v-if="prereq.links" class="mt-2 flex flex-wrap gap-2">
                    <Button
                      v-for="link in prereq.links"
                      :key="link.url"
                      variant="outline"
                      size="sm"
                      @click="openLink(link.url)"
                    >
                      <ExternalLink class="h-3 w-3 mr-1" />
                      {{ link.label }}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle class="flex items-center gap-2">
              <Settings class="h-5 w-5" />
              Configuration Steps
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div class="space-y-6">
              <div
                v-for="(step, index) in getConfigurationSteps(pluginName)"
                :key="index"
                class="relative"
              >
                <div
                  v-if="index < getConfigurationSteps(pluginName).length - 1"
                  class="absolute left-4 top-10 w-0.5 h-6 bg-border"
                ></div>

                <div class="flex items-start gap-4">
                  <div class="flex-shrink-0">
                    <div
                      class="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-medium text-sm"
                    >
                      {{ index + 1 }}
                    </div>
                  </div>
                  <div class="flex-1">
                    <h4 class="font-medium mb-2">{{ step.title }}</h4>
                    <p class="text-sm text-muted-foreground mb-3">
                      {{ step.description }}
                    </p>

                    <div
                      v-if="step.code"
                      class="bg-muted p-3 rounded-lg text-sm font-mono mb-3"
                    >
                      <pre>{{ step.code }}</pre>
                    </div>

                    <div v-if="step.image" class="mb-3">
                      <img
                        :src="step.image"
                        :alt="step.title"
                        class="rounded-lg border max-w-full"
                      />
                    </div>

                    <Alert v-if="step.warning" class="mb-3">
                      <AlertTriangle class="h-4 w-4" />
                      <AlertTitle>Important</AlertTitle>
                      <AlertDescription>{{ step.warning }}</AlertDescription>
                    </Alert>

                    <div
                      v-if="step.tips"
                      class="bg-blue-50 dark:bg-blue-950/20 p-3 rounded-lg"
                    >
                      <div class="flex items-start gap-2">
                        <Lightbulb
                          class="h-4 w-4 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0"
                        />
                        <div>
                          <p
                            class="text-sm font-medium text-blue-800 dark:text-blue-200"
                          >
                            Pro Tip
                          </p>
                          <p class="text-sm text-blue-700 dark:text-blue-300">
                            {{ step.tips }}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle class="flex items-center gap-2">
              <AlertCircle class="h-5 w-5" />
              Common Issues & Solutions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div class="space-y-4">
              <div
                v-for="(issue, index) in getCommonIssues(pluginName)"
                :key="index"
                class="border rounded-lg p-4"
              >
                <h4 class="font-medium mb-2 flex items-center gap-2">
                  <AlertTriangle class="h-4 w-4 text-amber-500" />
                  {{ issue.problem }}
                </h4>
                <p class="text-sm text-muted-foreground mb-2">
                  {{ issue.cause }}
                </p>
                <div class="bg-green-50 dark:bg-green-950/20 p-3 rounded">
                  <p
                    class="text-sm font-medium text-green-800 dark:text-green-200 mb-1"
                  >
                    Solution:
                  </p>
                  <p class="text-sm text-green-700 dark:text-green-300">
                    {{ issue.solution }}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle class="flex items-center gap-2">
              <TestTube class="h-5 w-5" />
              Testing Your Configuration
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div class="space-y-4">
              <p class="text-sm text-muted-foreground">
                Once you've completed the configuration, test your plugin to
                ensure everything is working correctly.
              </p>
              <div class="flex items-center gap-3">
                <Button @click="startConfiguration">
                  <Settings class="h-4 w-4 mr-2" />
                  Start Configuration
                </Button>
                <Button variant="outline" @click="testConnection">
                  <TestTube class="h-4 w-4 mr-2" />
                  Test Connection
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <DialogFooter>
        <Button variant="outline" @click="$emit('close')">Close Guide</Button>
        <Button @click="startConfiguration">
          <Settings class="h-4 w-4 mr-2" />
          Start Configuration
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import {
  BookOpen,
  Info,
  CheckSquare,
  Settings,
  ExternalLink,
  AlertCircle,
  AlertTriangle,
  Lightbulb,
  TestTube,
} from "lucide-vue-next";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface Props {
  open: boolean;
  pluginName: string;
  pluginInfo?: any;
}

interface Prerequisite {
  title: string;
  description: string;
  links?: Array<{ label: string; url: string }>;
}

interface ConfigurationStep {
  title: string;
  description: string;
  code?: string;
  image?: string;
  warning?: string;
  tips?: string;
}

interface CommonIssue {
  problem: string;
  cause: string;
  solution: string;
}

defineProps<Props>();
const emit = defineEmits<{
  close: [];
  "start-configuration": [];
  "test-connection": [];
}>();

function formatPluginName(name: string): string {
  return name
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function formatFeatureName(feature: string): string {
  return feature
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function getPluginDescription(pluginName: string): string {
  const descriptions: Record<string, string> = {
    "kerio-exchange":
      "Integrate with Kerio Connect and Microsoft Exchange servers to synchronize calendar events, appointments, and availability information. This plugin provides bidirectional sync capabilities and supports both on-premises and cloud-based Exchange servers.",
    "google-calendar":
      "Connect with Google Calendar to sync events and manage appointments across multiple calendars. Supports real-time synchronization and calendar sharing.",
    "outlook-365":
      "Integrate with Microsoft 365 and Outlook.com accounts to synchronize calendar data. Provides seamless integration with Office 365 environments.",
    caldav:
      "Connect with any CalDAV-compatible calendar server including Apple Calendar, NextCloud, and other standards-compliant calendar systems.",
  };

  return (
    descriptions[pluginName] ||
    "External calendar integration plugin for synchronizing appointments and events."
  );
}

function getPrerequisites(pluginName: string): Prerequisite[] {
  const prerequisites: Record<string, Prerequisite[]> = {
    "kerio-exchange": [
      {
        title: "Exchange Server Access",
        description:
          "Ensure you have access to an Exchange server with EWS (Exchange Web Services) enabled.",
        links: [
          {
            label: "Exchange Documentation",
            url: "https://docs.microsoft.com/en-us/exchange/",
          },
        ],
      },
      {
        title: "Service Account",
        description:
          "Create a dedicated service account with appropriate permissions for calendar access.",
      },
      {
        title: "Network Connectivity",
        description:
          "Verify that your application server can reach the Exchange server on the required ports (typically 443 for HTTPS).",
      },
      {
        title: "SSL Certificate",
        description:
          "Ensure the Exchange server has a valid SSL certificate or configure certificate validation appropriately.",
      },
    ],
    "google-calendar": [
      {
        title: "Google Cloud Project",
        description:
          "Create a Google Cloud project and enable the Google Calendar API.",
        links: [
          {
            label: "Google Cloud Console",
            url: "https://console.cloud.google.com/",
          },
          {
            label: "Calendar API Guide",
            url: "https://developers.google.com/calendar",
          },
        ],
      },
      {
        title: "OAuth 2.0 Credentials",
        description:
          "Create OAuth 2.0 client credentials for your application.",
      },
      {
        title: "API Quota",
        description:
          "Verify that your project has sufficient API quota for your expected usage.",
      },
    ],
  };

  return (
    prerequisites[pluginName] || [
      {
        title: "Server Access",
        description: "Ensure you have access to the target calendar server.",
      },
      {
        title: "Authentication Credentials",
        description:
          "Obtain the necessary authentication credentials (username, password, API keys, etc.).",
      },
    ]
  );
}

function getConfigurationSteps(pluginName: string): ConfigurationStep[] {
  const steps: Record<string, ConfigurationStep[]> = {
    "kerio-exchange": [
      {
        title: "Enter Server Details",
        description:
          "Configure the Exchange server connection settings including the server URL and authentication method.",
        tips: "Use the full EWS URL, typically ending with /ews/exchange.asmx",
      },
      {
        title: "Configure Authentication",
        description:
          "Set up the service account credentials that will be used to access the Exchange server.",
        warning:
          "Never use personal accounts for service integration. Always create dedicated service accounts.",
      },
      {
        title: "Set Sync Options",
        description:
          "Configure synchronization settings including sync frequency, date ranges, and conflict resolution.",
        tips: "Start with a longer sync interval (60+ minutes) and optimize based on your usage patterns.",
      },
      {
        title: "Map Calendar Fields",
        description:
          "Configure how calendar fields should be mapped between your system and Exchange.",
      },
      {
        title: "Test Connection",
        description:
          "Verify that the plugin can successfully connect to your Exchange server and access calendar data.",
      },
    ],
    "google-calendar": [
      {
        title: "OAuth Setup",
        description:
          "Configure OAuth 2.0 authentication using your Google Cloud project credentials.",
        tips: "Make sure to add your domain to the authorized redirect URIs.",
      },
      {
        title: "Select Calendars",
        description:
          "Choose which Google calendars should be synchronized with your application.",
      },
      {
        title: "Configure Sync Settings",
        description:
          "Set up synchronization frequency and data mapping options.",
      },
      {
        title: "Test Integration",
        description:
          "Verify the connection and perform a test sync to ensure everything works correctly.",
      },
    ],
  };

  return (
    steps[pluginName] || [
      {
        title: "Enter Connection Details",
        description:
          "Configure the server connection settings and authentication credentials.",
      },
      {
        title: "Configure Sync Options",
        description:
          "Set up synchronization frequency and data mapping preferences.",
      },
      {
        title: "Test Configuration",
        description:
          "Verify that the plugin can successfully connect and sync data.",
      },
    ]
  );
}

function getCommonIssues(pluginName: string): CommonIssue[] {
  const issues: Record<string, CommonIssue[]> = {
    "kerio-exchange": [
      {
        problem: "Connection Timeout",
        cause:
          "The plugin cannot connect to the Exchange server within the specified timeout period.",
        solution:
          "Check network connectivity, verify the server URL is correct, and ensure the Exchange server is accessible. Consider increasing the timeout value if the server is slow to respond.",
      },
      {
        problem: "Authentication Failed",
        cause:
          "Invalid credentials or insufficient permissions for the service account.",
        solution:
          'Verify the username and password are correct. Ensure the service account has the necessary permissions to access calendar data (typically "ApplicationImpersonation" role).',
      },
      {
        problem: "SSL Certificate Errors",
        cause:
          "The Exchange server's SSL certificate is not trusted or has expired.",
        solution:
          "Install the proper SSL certificate chain on your application server, or configure the plugin to accept self-signed certificates if appropriate for your environment.",
      },
      {
        problem: "Sync Conflicts",
        cause:
          "Events are being modified in both systems simultaneously, causing conflicts.",
        solution:
          "Configure conflict resolution rules in the plugin settings. Consider implementing event locking or establishing clear ownership rules for calendar events.",
      },
    ],
  };

  return (
    issues[pluginName] || [
      {
        problem: "Connection Issues",
        cause: "Unable to establish connection to the calendar server.",
        solution:
          "Verify server URL, credentials, and network connectivity. Check firewall settings and SSL certificates.",
      },
      {
        problem: "Sync Errors",
        cause:
          "Data synchronization is failing or producing unexpected results.",
        solution:
          "Review field mappings, check data formats, and verify permissions. Consider adjusting sync frequency or conflict resolution settings.",
      },
    ]
  );
}

function openLink(url: string) {
  window.open(url, "_blank", "noopener,noreferrer");
}

function startConfiguration() {
  emit("start-configuration");
  emit("close");
}

function testConnection() {
  emit("test-connection");
}
</script>
