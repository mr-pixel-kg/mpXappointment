<script setup lang="ts">
import { ref, computed, onMounted, watch } from "vue";
import { useFilter } from "reka-ui";

import CalendarService from "@/services/calendar.service.ts";
import { useOrganizationStore } from "@/stores/organization.store.ts";
import {
  Combobox,
  ComboboxAnchor,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import {
  TagsInput,
  TagsInputInput,
  TagsInputItem,
  TagsInputItemDelete,
  TagsInputItemText,
} from "@/components/ui/tags-input";

interface Props {
  modelValue: string[];
  placeholder?: string;
  maxTags?: number;
  disabled?: boolean;
  class?: string;
}

interface Emits {
  (e: "update:modelValue", value: string[]): void;
}

const props = withDefaults(defineProps<Props>(), {
  placeholder: "Add tags...",
  maxTags: 10,
  disabled: false,
  class: "",
});

const emit = defineEmits<Emits>();

const organizationStore = useOrganizationStore();
const loadingTags = ref(false);
const allTags = ref<string[]>([]);
const searchTerm = ref("");
const open = ref(false);

async function loadOrganizationTags() {
  if (!organizationStore.currentOrganization?.id) return;

  loadingTags.value = true;
  try {
    allTags.value = await CalendarService.getOrganizationCalendarTags(
      organizationStore.currentOrganization.id,
    );
  } catch (error) {
    console.error("Failed to load organization tags:", error);
    allTags.value = [];
  } finally {
    loadingTags.value = false;
  }
}

watch(
  () => organizationStore.currentOrganization?.id,
  () => {
    loadOrganizationTags();
  },
  { immediate: true },
);

onMounted(() => {
  loadOrganizationTags();
});

const { contains } = useFilter({ sensitivity: "base" });
const filteredTags = computed(() => {
  const currentTags = props.modelValue || [];
  const options = allTags.value.filter((tag) => !currentTags.includes(tag));
  return searchTerm.value
    ? options.filter((tag) => contains(tag, searchTerm.value))
    : options;
});

function addTag(tagValue: string) {
  const trimmed = tagValue.trim();
  const currentTags = props.modelValue || [];

  if (
    !trimmed ||
    currentTags.includes(trimmed) ||
    currentTags.length >= props.maxTags
  ) {
    return;
  }

  emit("update:modelValue", [...currentTags, trimmed]);
  searchTerm.value = "";
  open.value = false;
}
function onTagEnter() {
  if (searchTerm.value.trim()) {
    addTag(searchTerm.value);
  }
}

function onTagSelect(tagValue: string) {
  addTag(tagValue);
}
</script>
<template>
  <Combobox v-model:open="open" :ignore-filter="true" multiple>
    <ComboboxAnchor as-child>
      <TagsInput
        :model-value="props.modelValue"
        :disabled="props.disabled"
        class="w-full"
        @update:model-value="
          (val) =>
            emit(
              'update:modelValue',
              val.filter((v): v is string => typeof v === 'string'),
            )
        "
      >
        <div class="flex gap-2 flex-wrap items-center">
          <TagsInputItem
            v-for="tag in props.modelValue"
            :key="tag"
            :value="tag"
          >
            <TagsInputItemText />
            <TagsInputItemDelete />
          </TagsInputItem>
        </div>

        <ComboboxInput v-model="searchTerm" as-child>
          <TagsInputInput
            :placeholder="props.placeholder"
            :disabled="props.disabled"
            class="w-full p-0 border-none focus-visible:ring-0 h-auto"
            @keydown.enter.prevent="onTagEnter"
          />
        </ComboboxInput>
      </TagsInput>

      <ComboboxList>
        <ComboboxEmpty>
          <div class="text-sm text-muted-foreground">
            {{
              loadingTags
                ? "Loading tags..."
                : searchTerm
                  ? "No matching tags found"
                  : "No tags available"
            }}
          </div>
        </ComboboxEmpty>
        <ComboboxGroup>
          <ComboboxItem
            v-for="tag in filteredTags"
            :key="tag"
            :value="tag"
            @select.prevent="onTagSelect(tag)"
          >
            {{ tag }}
          </ComboboxItem>
        </ComboboxGroup>
      </ComboboxList>
    </ComboboxAnchor>
  </Combobox>
</template>
