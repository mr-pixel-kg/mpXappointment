<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import draggable from 'vuedraggable';
import {
  MoreHorizontal,
  Plus,
  Pencil,
  Trash2,
  Calendar,
  FileText,
  Group,
  GripVertical,
} from 'lucide-vue-next';
import type { TagResponseDto, UpdateTagItemDto } from '@/types';
import { TagScope } from '@/types';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { getContrastColor } from '@/utils/color';
import TagDialog from './TagDialog.vue';

const { t } = useI18n();

const props = defineProps<{
  tags: TagResponseDto[];
  isLoading?: boolean;
  canManage?: boolean;
}>();

const emit = defineEmits<{
  save: [tags: UpdateTagItemDto[]];
}>();

const searchQuery = ref('');
const showTagDialog = ref(false);
const editingTag = ref<TagResponseDto | null>(null);
const showDeleteDialog = ref(false);
const tagToDelete = ref<TagResponseDto | null>(null);
const isSaving = ref(false);

const isSearching = computed(() => !!searchQuery.value.trim());

const localTags = ref<TagResponseDto[]>([]);

watch(
  () => props.tags,
  (newTags) => {
    localTags.value = [...newTags];
  },
  { immediate: true },
);

function toUpdateDto(tag: TagResponseDto): UpdateTagItemDto {
  return {
    id: tag.id,
    name: tag.name,
    description: tag.description,
    color: tag.color,
    scope: tag.scope,
    isGroup: tag.isGroup,
  };
}

function handleReorder() {
  emit('save', localTags.value.map(toUpdateDto));
}

const filteredTags = computed(() => {
  if (!searchQuery.value.trim()) return localTags.value;
  const query = searchQuery.value.trim().toLowerCase();
  return localTags.value.filter(
    (tag) =>
      tag.name.toLowerCase().includes(query) ||
      (tag.description && tag.description.toLowerCase().includes(query)),
  );
});

function getScopeLabel(scope: TagResponseDto['scope']): string {
  if (scope === TagScope.CALENDAR) return t('organizations.settings.tagsManager.scopeCalendar');
  if (scope === TagScope.FORM) return t('organizations.settings.tagsManager.scopeForm');
  return t('organizations.settings.tagsManager.scopeAll');
}

function getScopeBadgeClass(scope: TagResponseDto['scope']): string {
  if (scope === TagScope.CALENDAR) return 'border-blue-500/50 bg-blue-500/10 text-blue-600';
  if (scope === TagScope.FORM) return 'border-purple-500/50 bg-purple-500/10 text-purple-600';
  return 'border-gray-500/50 bg-gray-500/10 text-gray-600';
}

function handleAdd() {
  editingTag.value = null;
  showTagDialog.value = true;
}

function handleEdit(tag: TagResponseDto) {
  editingTag.value = tag;
  showTagDialog.value = true;
}

function handleDeleteClick(tag: TagResponseDto) {
  tagToDelete.value = tag;
  showDeleteDialog.value = true;
}

async function confirmDelete() {
  if (!tagToDelete.value) return;

  const updatedTags: UpdateTagItemDto[] = localTags.value
    .filter((tag) => tag.id !== tagToDelete.value!.id)
    .map(toUpdateDto);

  isSaving.value = true;
  emit('save', updatedTags);
  showDeleteDialog.value = false;
  tagToDelete.value = null;
  isSaving.value = false;
}

function handleDialogSave(data: UpdateTagItemDto) {
  let updatedTags: UpdateTagItemDto[];

  if (data.id) {
    updatedTags = localTags.value.map((tag) =>
      tag.id === data.id ? { ...toUpdateDto(tag), ...data } : toUpdateDto(tag),
    );
  } else {
    updatedTags = [...localTags.value.map(toUpdateDto), data];
  }

  emit('save', updatedTags);
  showTagDialog.value = false;
  editingTag.value = null;
}
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between gap-4">
      <Input
        v-model="searchQuery"
        :placeholder="t('organizations.settings.tagsManager.searchPlaceholder')"
        class="max-w-sm"
      />
      <Tooltip v-if="!props.canManage">
        <TooltipTrigger as-child>
          <span>
            <Button disabled>
              <Plus class="h-4 w-4" />
              {{ t('organizations.settings.tagsManager.add') }}
            </Button>
          </span>
        </TooltipTrigger>
        <TooltipContent>{{ t('permissions.readOnly.tooltip') }}</TooltipContent>
      </Tooltip>
      <Button
        v-else
        @click="handleAdd"
      >
        <Plus class="h-4 w-4" />
        {{ t('organizations.settings.tagsManager.add') }}
      </Button>
    </div>

    <div
      v-if="props.isLoading"
      class="space-y-3"
    >
      <Skeleton class="h-14 w-full" />
      <Skeleton class="h-14 w-full" />
      <Skeleton class="h-14 w-full" />
    </div>

    <div
      v-else
      class="rounded-md border"
    >
      <div class="bg-muted/50 flex items-center justify-between border-b px-4 py-3">
        <span class="text-sm font-medium">
          {{ t('organizations.settings.tagsManager.count', { count: filteredTags.length }) }}
        </span>
      </div>

      <draggable
        v-if="filteredTags.length"
        v-model="localTags"
        item-key="id"
        handle=".drag-handle"
        ghost-class="opacity-50"
        :disabled="!props.canManage || isSearching"
        @end="handleReorder"
      >
        <template #item="{ element: tag }">
          <div class="group flex items-center border-b px-4 py-3 last:border-b-0">
            <div
              v-if="props.canManage && !isSearching"
              class="drag-handle text-muted-foreground mr-2 shrink-0 cursor-grab opacity-0 transition-opacity group-hover:opacity-100"
            >
              <GripVertical class="h-4 w-4" />
            </div>

            <div class="w-44 shrink-0">
              <Badge
                :style="{
                  backgroundColor: tag.color || '#6b7280',
                  color: getContrastColor(tag.color),
                  borderColor: tag.color || '#6b7280',
                }"
              >
                {{ tag.name }}
              </Badge>
            </div>

            <div class="text-muted-foreground min-w-0 flex-1 truncate text-sm">
              {{ tag.description || '' }}
            </div>

            <div class="mx-2 shrink-0">
              <Badge
                variant="secondary"
                :class="getScopeBadgeClass(tag.scope)"
                class="text-xs"
              >
                {{ getScopeLabel(tag.scope) }}
              </Badge>
            </div>

            <div class="mx-2 w-5 shrink-0">
              <Group
                v-if="tag.isGroup"
                class="text-muted-foreground h-4 w-4"
              />
            </div>

            <div class="text-muted-foreground mx-2 flex shrink-0 items-center gap-3 text-sm">
              <span class="flex items-center gap-1">
                <Calendar class="h-3.5 w-3.5" />
                {{ tag.calendarCount ?? 0 }}
              </span>
              <span class="flex items-center gap-1">
                <FileText class="h-3.5 w-3.5" />
                {{ tag.formCount ?? 0 }}
              </span>
            </div>

            <div class="ml-2 shrink-0">
              <DropdownMenu v-if="props.canManage">
                <DropdownMenuTrigger as-child>
                  <Button
                    variant="ghost"
                    size="icon"
                    class="h-8 w-8"
                  >
                    <MoreHorizontal class="h-4 w-4" />
                    <span class="sr-only">{{ t('common.actions.openMenu') }}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem @click="handleEdit(tag)">
                    <Pencil class="mr-2 h-4 w-4" />
                    {{ t('organizations.settings.tagsManager.edit') }}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    class="text-destructive focus:text-destructive"
                    @click="handleDeleteClick(tag)"
                  >
                    <Trash2 class="mr-2 h-4 w-4" />
                    {{ t('organizations.settings.tagsManager.delete') }}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </template>
      </draggable>

      <div
        v-else-if="searchQuery.trim()"
        class="text-muted-foreground flex h-24 items-center justify-center text-sm"
      >
        {{ t('organizations.settings.tagsManager.noResults') }}
      </div>
      <div
        v-else
        class="text-muted-foreground flex h-24 items-center justify-center text-sm"
      >
        {{ t('organizations.settings.tagsManager.empty') }}
      </div>
    </div>

    <TagDialog
      :open="showTagDialog"
      :tag="editingTag"
      :is-loading="isSaving"
      @update:open="showTagDialog = $event"
      @save="handleDialogSave"
    />

    <AlertDialog v-model:open="showDeleteDialog">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {{ t('organizations.settings.tagsManager.deleteConfirmTitle') }}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {{
              t('organizations.settings.tagsManager.deleteConfirmDescription', {
                name: tagToDelete?.name,
              })
            }}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{{ t('common.actions.cancel') }}</AlertDialogCancel>
          <AlertDialogAction
            class="bg-destructive hover:bg-destructive/90 text-white"
            @click="confirmDelete"
          >
            {{ t('organizations.settings.tagsManager.delete') }}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
