<script lang="ts">
let isHtmlServiceRegistered = false;
</script>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import type * as Monaco from 'monaco-editor';
import { useTheme } from '@/composables/useTheme';
import type { TemplateVariable, ValidationResult } from '@/types/mail-template.types';
import { LIQUID_LANGUAGE_ID, LIQUID_TAG_COMPLETIONS } from './liquid-language';

const props = defineProps<{
  modelValue: string;
  translationVars: TemplateVariable[];
  dataVars: TemplateVariable[];
  validationResult: ValidationResult | null;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: string];
}>();

const { t } = useI18n();
const { colorMode } = useTheme();

const editorContainer = ref<HTMLDivElement>();
const editorInstance = shallowRef<Monaco.editor.IStandaloneCodeEditor | null>(null);

let monaco: typeof Monaco | null = null;
let overflowWidgetsDomNode: HTMLDivElement | null = null;
let completionDispose: (() => void) | null = null;
let isUpdatingFromProp = false;

function isDarkTheme(): boolean {
  if (colorMode.value === 'dark') return true;
  if (colorMode.value === 'light') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function flattenVariables(variables: TemplateVariable[]): TemplateVariable[] {
  return variables.flatMap((variable) => [variable, ...flattenVariables(variable.children ?? [])]);
}

function registerLiquidWorker(): void {
  const environment = self.MonacoEnvironment;
  if (!environment) return;

  const { getWorker, getWorkerUrl } = environment;

  if (getWorker) {
    environment.getWorker = (moduleId: string, label: string) =>
      getWorker(moduleId, label === LIQUID_LANGUAGE_ID ? 'html' : label);
    return;
  }

  if (getWorkerUrl) {
    environment.getWorkerUrl = (moduleId: string, label: string) =>
      getWorkerUrl(moduleId, label === LIQUID_LANGUAGE_ID ? 'html' : label);
  }
}

function registerCompletions(): void {
  if (!monaco) return;

  completionDispose?.();

  const monacoRef = monaco;

  const provider = monacoRef.languages.registerCompletionItemProvider(LIQUID_LANGUAGE_ID, {
    triggerCharacters: ['{', '.', ' ', '%'],
    provideCompletionItems: (model: Monaco.editor.ITextModel, position: Monaco.Position) => {
      const variables = [
        ...flattenVariables(props.translationVars),
        ...flattenVariables(props.dataVars),
      ];

      const linePrefix = model.getValueInRange({
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: 1,
        endColumn: position.column,
      });

      const pathPrefix = /[\w.]*$/.exec(linePrefix)?.[0] ?? '';
      const range = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: position.column - pathPrefix.length,
        endColumn: position.column,
      };

      const isInsideLiquid = /\{\{[^}]*$|\{%[^%]*$/.test(linePrefix);
      const isInsideHtmlTag = !isInsideLiquid && /<[^>]*$/.test(linePrefix);

      if (isInsideHtmlTag) return { suggestions: [] };

      const variableSuggestions = variables
        .filter((variable) => variable.type !== 'object')
        .map((variable) => ({
          label: variable.path,
          kind: monacoRef.languages.CompletionItemKind.Variable,
          insertText: isInsideLiquid ? variable.path : `{{ ${variable.path} }}`,
          filterText: variable.path,
          detail: variable.type,
          documentation: t('mailTemplates.editor.variableHint', { path: variable.path }),
          range,
        }));

      const tagSuggestions = isInsideLiquid
        ? []
        : LIQUID_TAG_COMPLETIONS.map((tag) => ({
            label: tag.label,
            kind: monacoRef.languages.CompletionItemKind.Snippet,
            insertText: tag.insertText,
            insertTextRules: monacoRef.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            detail: t(tag.detailKey),
            range,
          }));

      return { suggestions: [...variableSuggestions, ...tagSuggestions] };
    },
  });

  completionDispose = () => provider.dispose();
}

function updateMarkers(): void {
  if (!monaco || !editorInstance.value) return;

  const model = editorInstance.value.getModel();
  if (!model) return;

  const result = props.validationResult;
  if (!result || result.valid) {
    monaco.editor.setModelMarkers(model, 'template-validation', []);
    return;
  }

  const markers = (result.errors ?? []).map((error) => {
    const line = error.line ?? 1;
    const column = error.column ?? 1;
    const lineLength = model.getLineMaxColumn(Math.min(line, model.getLineCount()));

    return {
      severity: monaco!.MarkerSeverity.Error,
      message: error.message,
      startLineNumber: line,
      startColumn: column,
      endLineNumber: line,
      endColumn: error.column ? Math.min(column + 20, lineLength) : lineLength,
    };
  });

  monaco.editor.setModelMarkers(model, 'template-validation', markers);
}

async function initEditor(): Promise<void> {
  await nextTick();
  if (!editorContainer.value) return;

  const [monacoModule, htmlContribution] = await Promise.all([
    import('monaco-editor/esm/vs/editor/editor.api'),
    import('monaco-editor/esm/vs/language/html/monaco.contribution'),
    import('monaco-editor/esm/vs/basic-languages/liquid/liquid.contribution'),
  ]);

  monaco = monacoModule;

  if (!isHtmlServiceRegistered) {
    isHtmlServiceRegistered = true;
    registerLiquidWorker();
    htmlContribution.registerHTMLLanguageService(LIQUID_LANGUAGE_ID, undefined, {
      completionItems: true,
      hovers: true,
      documentSymbols: true,
      links: true,
      documentHighlights: true,
      rename: true,
      colors: true,
      foldingRanges: true,
      selectionRanges: true,
      diagnostics: false,
      documentFormattingEdits: false,
      documentRangeFormattingEdits: false,
    });
  }

  registerCompletions();

  overflowWidgetsDomNode = document.createElement('div');
  overflowWidgetsDomNode.className = 'monaco-editor monaco-overflow-widgets';
  document.body.appendChild(overflowWidgetsDomNode);

  const editor = monacoModule.editor.create(editorContainer.value, {
    value: props.modelValue,
    language: LIQUID_LANGUAGE_ID,
    theme: isDarkTheme() ? 'vs-dark' : 'vs',
    readOnly: props.disabled,
    ariaLabel: t('mailTemplates.editor.ariaLabel'),
    minimap: { enabled: false },
    fontSize: 13,
    lineNumbers: 'on',
    wordWrap: 'on',
    tabSize: 2,
    automaticLayout: true,
    scrollBeyondLastLine: false,
    renderWhitespace: 'selection',
    fixedOverflowWidgets: true,
    overflowWidgetsDomNode,
    padding: { top: 12, bottom: 12 },
    scrollbar: {
      horizontal: 'auto',
      verticalScrollbarSize: 10,
      horizontalScrollbarSize: 10,
    },
    guides: { indentation: true },
    suggest: { showWords: false, showStatusBar: true },
    quickSuggestions: { other: true, strings: true, comments: false },
    accessibilitySupport: 'auto',
  });

  editor.onDidChangeModelContent(() => {
    if (isUpdatingFromProp) return;
    emit('update:modelValue', editor.getValue());
  });

  editorInstance.value = editor;

  updateMarkers();
}

watch(
  () => props.modelValue,
  (newValue) => {
    const editor = editorInstance.value;
    if (!editor || editor.getValue() === newValue) return;

    isUpdatingFromProp = true;
    editor.setValue(newValue);
    isUpdatingFromProp = false;
  },
);

watch(
  () => props.disabled,
  (disabled) => {
    editorInstance.value?.updateOptions({ readOnly: disabled });
  },
);

watch(() => props.validationResult, updateMarkers, { deep: true });

watch(colorMode, () => {
  monaco?.editor.setTheme(isDarkTheme() ? 'vs-dark' : 'vs');
});

onMounted(() => {
  void initEditor();
});

onBeforeUnmount(() => {
  completionDispose?.();
  editorInstance.value?.getModel()?.dispose();
  editorInstance.value?.dispose();
  overflowWidgetsDomNode?.remove();
  overflowWidgetsDomNode = null;
});
</script>

<template>
  <div
    ref="editorContainer"
    class="h-full min-h-100 w-full overflow-hidden rounded-md border"
    style="overscroll-behavior: contain"
  />
</template>
