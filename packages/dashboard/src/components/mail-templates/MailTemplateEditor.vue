<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { onBeforeRouteLeave } from 'vue-router';
import { storeToRefs } from 'pinia';
import { useI18n } from 'vue-i18n';
import {
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  GripVertical,
  Link2,
  RotateCcw,
  Save,
  Unlink,
} from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { useMailTemplates } from '@/composables/useMailTemplates';
import { useFormStore } from '@/stores/form.store';
import MailTemplateSelector from './MailTemplateSelector.vue';
import MonacoLiquidEditor from './MonacoLiquidEditor.vue';
import MailTemplatePreview from './MailTemplatePreview.vue';

const props = defineProps<{
  organizationId: string;
  formId: string;
}>();

const MIN_EDITOR_PERCENT = 25;
const MAX_EDITOR_PERCENT = 85;
const KEYBOARD_STEP_PERCENT = 5;

const { t } = useI18n();
const formStore = useFormStore();
const { isEditor } = storeToRefs(formStore);

const showPreview = ref(true);
const splitContainer = ref<HTMLDivElement>();
const editorWidthPercent = ref(60);
const isDragging = ref(false);

const {
  selectedType,
  selectedLanguage,
  body,
  subjectTemplate,
  translationVars,
  dataVars,
  previewHtml,
  previewSubject,
  previewError,
  validationResult,
  isValid,
  isCustomized,
  isLinked,
  unlinkedLanguages,
  isLoading,
  isSaving,
  isPreviewing,
  hasChanges,
  loadTemplate,
  save,
  resetToDefault,
  unlinkLanguage,
  relinkLanguage,
  confirmDiscard,
  onBodyChange,
  onSubjectChange,
} = useMailTemplates(
  () => props.organizationId,
  () => props.formId,
);

const scopeBadge = computed(() => {
  if (!isCustomized.value) return t('mailTemplates.scope.builtIn');
  return isLinked.value
    ? t('mailTemplates.scope.shared')
    : t('mailTemplates.scope.languageOnly', { language: selectedLanguage.value.toUpperCase() });
});

const canSave = computed(
  () => isEditor.value && hasChanges.value && isValid.value && !isSaving.value,
);

function clampPercent(percent: number): number {
  return Math.min(Math.max(percent, MIN_EDITOR_PERCENT), MAX_EDITOR_PERCENT);
}

function updateFromClientX(clientX: number) {
  if (!splitContainer.value) return;
  const rect = splitContainer.value.getBoundingClientRect();
  editorWidthPercent.value = clampPercent(((clientX - rect.left) / rect.width) * 100);
}

function onDragMove(event: MouseEvent) {
  if (!isDragging.value) return;
  updateFromClientX(event.clientX);
}

function onTouchMove(event: TouchEvent) {
  if (!isDragging.value) return;
  const touch = event.touches[0];
  if (touch) updateFromClientX(touch.clientX);
}

function stopDragging() {
  isDragging.value = false;
  document.body.style.cursor = '';
  document.body.style.userSelect = '';
  removeDragListeners();
}

function addDragListeners() {
  document.addEventListener('mousemove', onDragMove);
  document.addEventListener('mouseup', stopDragging);
  document.addEventListener('touchmove', onTouchMove, { passive: true });
  document.addEventListener('touchend', stopDragging);
  document.addEventListener('touchcancel', stopDragging);
}

function removeDragListeners() {
  document.removeEventListener('mousemove', onDragMove);
  document.removeEventListener('mouseup', stopDragging);
  document.removeEventListener('touchmove', onTouchMove);
  document.removeEventListener('touchend', stopDragging);
  document.removeEventListener('touchcancel', stopDragging);
}

function startDragging() {
  isDragging.value = true;
  document.body.style.cursor = 'col-resize';
  document.body.style.userSelect = 'none';
  addDragListeners();
}

function onDragStart(event: MouseEvent) {
  event.preventDefault();
  startDragging();
}

function onTouchStart() {
  startDragging();
}

function onSeparatorKeydown(event: KeyboardEvent) {
  const step =
    event.key === 'ArrowLeft'
      ? -KEYBOARD_STEP_PERCENT
      : event.key === 'ArrowRight'
        ? KEYBOARD_STEP_PERCENT
        : 0;

  if (step === 0) {
    if (event.key === 'Home') {
      event.preventDefault();
      editorWidthPercent.value = MIN_EDITOR_PERCENT;
    } else if (event.key === 'End') {
      event.preventDefault();
      editorWidthPercent.value = MAX_EDITOR_PERCENT;
    }
    return;
  }

  event.preventDefault();
  editorWidthPercent.value = clampPercent(editorWidthPercent.value + step);
}

onBeforeRouteLeave(() => confirmDiscard());

function onBeforeUnloadHandler(event: BeforeUnloadEvent) {
  if (!hasChanges.value) return;
  event.preventDefault();
  event.returnValue = '';
}

onMounted(() => {
  void loadTemplate();
  window.addEventListener('beforeunload', onBeforeUnloadHandler);
});

onBeforeUnmount(() => {
  removeDragListeners();
  window.removeEventListener('beforeunload', onBeforeUnloadHandler);
});
</script>

<template>
  <Card
    class="flex flex-col"
    style="min-height: calc(100vh - 280px)"
  >
    <CardHeader>
      <div class="flex items-center justify-between">
        <div>
          <CardTitle>{{ t('mailTemplates.title') }}</CardTitle>
          <CardDescription>{{ t('mailTemplates.description') }}</CardDescription>
        </div>
        <div
          class="flex items-center gap-2"
          aria-live="polite"
        >
          <Badge variant="secondary">
            {{ scopeBadge }}
          </Badge>
          <Badge
            v-if="validationResult?.valid"
            variant="outline"
            class="border-green-500/50 bg-green-500/10 text-green-600 dark:text-green-400"
          >
            <Check class="mr-1 h-3 w-3" />
            {{ t('mailTemplates.valid') }}
          </Badge>
          <Badge
            v-else-if="validationResult"
            variant="destructive"
          >
            <AlertCircle class="mr-1 h-3 w-3" />
            {{ t('mailTemplates.invalid') }}
          </Badge>
        </div>
      </div>
    </CardHeader>
    <CardContent class="flex flex-1 flex-col gap-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <MailTemplateSelector
          v-model:template-type="selectedType"
          v-model:language="selectedLanguage"
          :unlinked-languages="unlinkedLanguages"
          :disabled="isLoading"
        />
        <div class="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            @click="showPreview = !showPreview"
          >
            <component
              :is="showPreview ? EyeOff : Eye"
              class="mr-2 h-4 w-4"
            />
            {{ showPreview ? t('mailTemplates.hidePreview') : t('mailTemplates.showPreview') }}
          </Button>
          <Button
            variant="outline"
            size="sm"
            :disabled="!isEditor || isLoading"
            @click="isLinked ? unlinkLanguage() : relinkLanguage()"
          >
            <component
              :is="isLinked ? Unlink : Link2"
              class="mr-2 h-4 w-4"
            />
            {{
              isLinked
                ? t('mailTemplates.unlinkLanguage', { language: selectedLanguage.toUpperCase() })
                : t('mailTemplates.relinkLanguage', { language: selectedLanguage.toUpperCase() })
            }}
          </Button>
          <Button
            variant="outline"
            size="sm"
            :disabled="!isEditor || !isCustomized"
            @click="resetToDefault"
          >
            <RotateCcw class="mr-2 h-4 w-4" />
            {{ t('mailTemplates.resetToDefault') }}
          </Button>
          <Button
            size="sm"
            :disabled="!canSave"
            @click="save"
          >
            <Save class="mr-2 h-4 w-4" />
            {{ isSaving ? t('mailTemplates.saving') : t('mailTemplates.save') }}
          </Button>
        </div>
      </div>

      <p
        v-if="!isEditor"
        class="text-muted-foreground text-sm"
      >
        {{ t('mailTemplates.readOnlyHint') }}
      </p>

      <p
        v-else-if="isLinked"
        class="text-muted-foreground text-sm"
      >
        {{ t('mailTemplates.sharedHint') }}
      </p>

      <div class="flex flex-col gap-1.5">
        <Label for="mail-template-subject">{{ t('mailTemplates.subjectLabel') }}</Label>
        <Input
          id="mail-template-subject"
          :model-value="subjectTemplate"
          :placeholder="t('mailTemplates.subjectPlaceholder')"
          :disabled="!isEditor || isLoading"
          @update:model-value="onSubjectChange(String($event))"
        />
      </div>

      <div
        v-if="isLoading"
        class="flex min-h-100 flex-1 gap-2"
      >
        <Skeleton
          class="rounded-md"
          :style="{ width: showPreview ? `${editorWidthPercent}%` : '100%' }"
        />
        <Skeleton
          v-if="showPreview"
          class="rounded-md"
          :style="{ width: `${100 - editorWidthPercent}%` }"
        />
      </div>

      <div
        v-else
        ref="splitContainer"
        class="flex min-h-100 flex-1"
      >
        <div
          class="flex flex-col overflow-hidden"
          :style="{ width: showPreview ? `${editorWidthPercent}%` : '100%' }"
        >
          <MonacoLiquidEditor
            :model-value="body"
            :translation-vars="translationVars"
            :data-vars="dataVars"
            :validation-result="validationResult"
            :disabled="!isEditor"
            @update:model-value="onBodyChange"
          />
        </div>

        <div
          v-if="showPreview"
          class="group flex w-2 shrink-0 cursor-col-resize touch-none items-center justify-center"
          role="separator"
          tabindex="0"
          aria-orientation="vertical"
          :aria-label="t('mailTemplates.resizeEditor')"
          :aria-valuenow="Math.round(editorWidthPercent)"
          :aria-valuemin="MIN_EDITOR_PERCENT"
          :aria-valuemax="MAX_EDITOR_PERCENT"
          @mousedown="onDragStart"
          @touchstart="onTouchStart"
          @keydown="onSeparatorKeydown"
        >
          <div
            class="bg-border group-hover:bg-primary/50 group-focus-visible:bg-primary flex h-8 w-1 items-center justify-center rounded-full transition-colors"
          >
            <GripVertical
              class="text-muted-foreground group-hover:text-primary h-3 w-3 transition-colors"
            />
          </div>
        </div>

        <div
          v-if="showPreview"
          class="flex flex-col overflow-hidden"
          :style="{
            width: `${100 - editorWidthPercent}%`,
            pointerEvents: isDragging ? 'none' : 'auto',
          }"
        >
          <MailTemplatePreview
            :html="previewHtml"
            :subject="previewSubject"
            :error="previewError"
            :is-loading="isPreviewing"
          />
        </div>
      </div>
    </CardContent>
  </Card>
</template>
