import { ref, computed, type Ref } from "vue";
import type { PluginDto } from "@/services/plugin.service";
import type { PluginCategory } from "@/components/modules/plugins/PluginCategoryBadge.vue";

export type PluginStatus = "all" | "installed" | "available";
export type PluginSortBy = "name" | "recent" | "popular" | "author";

export function usePluginFilters(
  plugins: Ref<PluginDto[]>,
  scope: "organization" | "calendar" = "organization",
  calendarId?: string,
) {
  const searchQuery = ref("");
  const selectedCategory = ref<PluginCategory | "all">("all");
  const selectedStatus = ref<PluginStatus>("all");
  const sortBy = ref<PluginSortBy>("name");

  function getPluginCategory(plugin: PluginDto): PluginCategory {
    if (!plugin.tags || plugin.tags.length === 0) return "other";

    const tagMap: Record<string, PluginCategory> = {
      automation: "automation",
      workflow: "automation",
      calendar: "calendar-sync",
      sync: "calendar-sync",
      notification: "notifications",
      notifications: "notifications",
      alert: "notifications",
      integration: "integration",
      api: "integration",
      productivity: "productivity",
      tools: "productivity",
      storage: "storage",
      database: "storage",
      communication: "communication",
      messaging: "communication",
      email: "communication",
      video: "video",
      conferencing: "video",
      documents: "documents",
      files: "documents",
    };

    for (const tag of plugin.tags) {
      const category = tagMap[tag.toLowerCase()];
      if (category) return category;
    }

    return "other";
  }

  function isPluginInstalled(plugin: PluginDto): boolean {
    if (scope === "organization") {
      return plugin.activations.some((a) => a.scope === "organization");
    } else {
      return plugin.activations.some(
        (a) => a.scope === "calendar" && a.calendarId === calendarId,
      );
    }
  }

  function isPluginActive(plugin: PluginDto): boolean {
    if (scope === "organization") {
      return plugin.activations.some(
        (a) => a.scope === "organization" && a.enabled,
      );
    } else {
      return plugin.activations.some(
        (a) =>
          a.scope === "calendar" && a.calendarId === calendarId && a.enabled,
      );
    }
  }

  function getPluginStatus(plugin: PluginDto): PluginStatus {
    if (isPluginInstalled(plugin)) return "installed";
    return "available";
  }

  const filteredPlugins = computed(() => {
    let result = [...plugins.value];

    if (searchQuery.value.trim()) {
      const query = searchQuery.value.toLowerCase();
      result = result.filter(
        (plugin) =>
          plugin.name.toLowerCase().includes(query) ||
          plugin.description.toLowerCase().includes(query) ||
          plugin.author.toLowerCase().includes(query) ||
          plugin.tags?.some((tag) => tag.toLowerCase().includes(query)),
      );
    }

    if (selectedCategory.value !== "all") {
      result = result.filter(
        (plugin) => getPluginCategory(plugin) === selectedCategory.value,
      );
    }

    if (selectedStatus.value !== "all") {
      result = result.filter(
        (plugin) => getPluginStatus(plugin) === selectedStatus.value,
      );
    }

    switch (sortBy.value) {
      case "name":
        result.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "author":
        result.sort((a, b) => a.author.localeCompare(b.author));
        break;
      case "recent":
        result.sort((a, b) => {
          const aDate = a.activations[0]?.activatedAt || new Date(0);
          const bDate = b.activations[0]?.activatedAt || new Date(0);
          return new Date(bDate).getTime() - new Date(aDate).getTime();
        });
        break;
      case "popular":
        result.sort((a, b) => b.activations.length - a.activations.length);
        break;
    }

    return result;
  });

  const pluginsByStatus = computed(() => {
    const installed = plugins.value.filter((p) => isPluginInstalled(p));
    const active = installed.filter((p) => isPluginActive(p));
    const available = plugins.value.filter((p) => !isPluginInstalled(p));

    return {
      all: plugins.value,
      installed,
      active,
      available,
    };
  });

  const categoryCounts = computed(() => {
    const counts: Record<PluginCategory | "all", number> = {
      all: plugins.value.length,
      automation: 0,
      "calendar-sync": 0,
      notifications: 0,
      integration: 0,
      productivity: 0,
      storage: 0,
      communication: 0,
      video: 0,
      documents: 0,
      other: 0,
    };

    plugins.value.forEach((plugin) => {
      const category = getPluginCategory(plugin);
      counts[category]++;
    });

    return counts;
  });

  function resetFilters() {
    searchQuery.value = "";
    selectedCategory.value = "all";
    selectedStatus.value = "all";
    sortBy.value = "name";
  }

  const hasActiveFilters = computed(() => {
    return (
      searchQuery.value.trim() !== "" ||
      selectedCategory.value !== "all" ||
      sortBy.value !== "name"
    );
  });

  return {
    searchQuery,
    selectedCategory,
    selectedStatus,
    sortBy,
    filteredPlugins,
    pluginsByStatus,
    categoryCounts,
    hasActiveFilters,
    getPluginCategory,
    isPluginInstalled,
    isPluginActive,
    resetFilters,
  };
}
