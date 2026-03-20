<script setup lang="ts">
import { ref, computed, watch, onMounted, nextTick } from 'vue';
import { useI18n } from 'vue-i18n';
import { GripVertical, ChevronDown, Braces } from 'lucide-vue-next';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel, FieldDescription, FieldError } from '@/components/ui/field';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import type { ConfigField, TemplateVariable } from '@/types';

const MIME_TYPE = 'application/x-template-variable';
const MIME_MOVE = 'application/x-template-move';

const BADGE_CLASS =
  'inline-flex items-center rounded-md bg-primary/10 text-primary border border-primary/20 px-1.5 text-[13px] font-medium whitespace-nowrap select-none cursor-grab mx-px leading-[1.4]';
const BADGE_UNKNOWN_CLASS =
  'inline-flex items-center rounded-md bg-muted text-muted-foreground border border-dashed border-muted-foreground/30 px-1.5 text-[13px] font-medium whitespace-nowrap select-none cursor-grab mx-px leading-[1.4]';

const { t } = useI18n();

const props = defineProps<{
  fieldKey: string;
  config: ConfigField;
  modelValue?: string | null;
  inheritedValue?: string | null;
  error?: string;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: string];
}>();

const editorRef = ref<HTMLDivElement>();
const dropdownRef = ref<HTMLDivElement>();
const variablesPanelOpen = ref(true);
const isInternalUpdate = ref(false);
const isDragOver = ref(false);
const dropdownOpen = ref(false);
const dropdownQuery = ref('');
const dropdownPos = ref({ left: 0, top: 0 });
const activeIndex = ref(0);
let savedRange: Range | null = null;
let dragSourceBadge: HTMLElement | null = null;
let autocompleteStart: { node: Text; offset: number } | null = null;
let isDropdownClick = false as boolean;

const variables = computed(() => props.config.variables ?? []);

const variableMap = computed(() => new Map(variables.value.map((v) => [v.key, v])));

const groupedVariables = computed(() => {
  const groups: Record<string, TemplateVariable[]> = {};
  const fallback = t('plugins.config.general');
  for (const v of variables.value) {
    const g = v.group || fallback;
    (groups[g] ??= []).push(v);
  }
  return groups;
});

const showInheritedBadge = computed(() => props.inheritedValue != null && !props.modelValue);

const placeholderText = computed(
  () =>
    (showInheritedBadge.value ? String(props.inheritedValue) : null) ||
    props.config.placeholder ||
    t('plugins.config.fields.template.placeholder'),
);

const filteredVariables = computed(() => {
  const q = dropdownQuery.value.toLowerCase();
  if (!q) return variables.value;
  return variables.value.filter(
    (v) => v.key.toLowerCase().includes(q) || v.label.toLowerCase().includes(q),
  );
});

type Segment = { type: 'text'; value: string } | { type: 'variable'; key: string };

function parse(raw: string): Segment[] {
  const segments: Segment[] = [];
  const regex = /\{(field:\w+|\w+)\}/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(raw)) !== null) {
    if (m.index > last) segments.push({ type: 'text', value: raw.slice(last, m.index) });
    segments.push({ type: 'variable', key: m[1]! });
    last = regex.lastIndex;
  }
  if (last < raw.length) segments.push({ type: 'text', value: raw.slice(last) });
  return segments;
}

function serialize(segments: Segment[]): string {
  return segments.map((s) => (s.type === 'text' ? s.value : `{${s.key}}`)).join('');
}

function labelFor(key: string): string {
  return variableMap.value.get(key)?.label ?? key;
}

function isBadge(node: Node | null): node is HTMLElement {
  return node instanceof HTMLElement && !!node.dataset.variableKey;
}

function findBadgeAncestor(node: Node | null): HTMLElement | null {
  let cur = node;
  while (cur && cur !== editorRef.value) {
    if (isBadge(cur)) return cur;
    cur = cur.parentNode;
  }
  return null;
}

function walkNodes(parent: Node): Segment[] {
  const segments: Segment[] = [];
  for (const node of parent.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent ?? '';
      if (text) segments.push({ type: 'text', value: text });
    } else if (isBadge(node)) {
      segments.push({ type: 'variable', key: node.dataset.variableKey! });
    } else if (node instanceof HTMLElement && node.tagName !== 'BR') {
      segments.push(...walkNodes(node));
    }
  }
  return segments;
}

function emitFromDOM() {
  const editor = editorRef.value;
  if (!editor) return;
  emit('update:modelValue', serialize(walkNodes(editor)));
}

function createBadge(key: string): HTMLSpanElement {
  const span = document.createElement('span');
  span.contentEditable = 'false';
  span.draggable = true;
  span.dataset.variableKey = key;
  span.className = variableMap.value.has(key) ? BADGE_CLASS : BADGE_UNKNOWN_CLASS;

  const label = document.createTextNode(labelFor(key));
  span.appendChild(label);

  if (!props.disabled) {
    const btn = document.createElement('span');
    btn.className =
      'inline-flex items-center ml-0.5 -mr-0.5 rounded-sm opacity-50 hover:opacity-100 cursor-pointer';
    btn.innerHTML =
      '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
    btn.addEventListener('mousedown', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      span.remove();
      emitFromDOM();
    });
    span.appendChild(btn);
  }

  span.addEventListener('dragstart', (ev) => {
    if (!ev.dataTransfer) return;
    dragSourceBadge = span;
    ev.dataTransfer.effectAllowed = 'move';
    ev.dataTransfer.setData(MIME_TYPE, key);
    ev.dataTransfer.setData(MIME_MOVE, '1');
    ev.dataTransfer.setData('text/plain', `{${key}}`);
    requestAnimationFrame(() => {
      span.style.opacity = '0.4';
    });
  });

  span.addEventListener('dragend', () => {
    span.style.opacity = '';
    dragSourceBadge = null;
  });

  return span;
}

function getSafeRange(e: DragEvent): Range {
  const editor = editorRef.value!;
  const range = document.caretRangeFromPoint?.(e.clientX, e.clientY);

  if (range && editor.contains(range.startContainer)) {
    const badge = findBadgeAncestor(range.startContainer);
    if (badge) {
      const r = document.createRange();
      const rect = badge.getBoundingClientRect();
      if (e.clientX < rect.left + rect.width / 2) {
        r.setStartBefore(badge);
      } else {
        r.setStartAfter(badge);
      }
      r.collapse(true);
      return r;
    }
    return range;
  }

  const r = document.createRange();
  r.selectNodeContents(editor);
  r.collapse(false);
  return r;
}

function insertBadgeAtRange(key: string, range: Range) {
  const badge = createBadge(key);
  range.insertNode(badge);
  range.setStartAfter(badge);
  range.setEndAfter(badge);
  const sel = window.getSelection();
  sel?.removeAllRanges();
  sel?.addRange(range);
  savedRange = range.cloneRange();
  emitFromDOM();
}

function getEditorRange(): Range {
  const editor = editorRef.value!;
  const sel = window.getSelection();
  if (sel && sel.rangeCount > 0 && editor.contains(sel.anchorNode)) {
    return sel.getRangeAt(0);
  }
  if (savedRange && editor.contains(savedRange.startContainer)) {
    return savedRange;
  }
  const r = document.createRange();
  r.selectNodeContents(editor);
  r.collapse(false);
  return r;
}

function tryDeleteAdjacentBadge(e: KeyboardEvent) {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return;
  const range = sel.getRangeAt(0);
  if (!range.collapsed) return;

  const { startContainer: container, startOffset: offset } = range;
  let target: Node | null = null;

  if (e.key === 'Backspace') {
    if (container.nodeType === Node.TEXT_NODE && offset === 0) {
      target = container.previousSibling ?? null;
    } else if (container === editorRef.value && offset > 0) {
      target = container.childNodes[offset - 1] ?? null;
    }
  } else if (e.key === 'Delete') {
    if (container.nodeType === Node.TEXT_NODE && offset === (container.textContent?.length ?? 0)) {
      target = container.nextSibling ?? null;
    } else if (container === editorRef.value && offset < container.childNodes.length) {
      target = container.childNodes[offset] ?? null;
    }
  }

  if (isBadge(target)) {
    e.preventDefault();
    target.remove();
    emitFromDOM();
  }
}

function renderEditor() {
  const editor = editorRef.value;
  if (!editor) return;
  isInternalUpdate.value = true;
  editor.innerHTML = '';

  for (const seg of parse(props.modelValue ?? '')) {
    editor.appendChild(
      seg.type === 'text' ? document.createTextNode(seg.value) : createBadge(seg.key),
    );
  }

  nextTick(() => {
    isInternalUpdate.value = false;
  });
}

function checkAutocomplete() {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return;
  const range = sel.getRangeAt(0);
  if (!range.collapsed || range.startContainer.nodeType !== Node.TEXT_NODE) {
    closeAutocomplete();
    return;
  }

  const node = range.startContainer as Text;
  const text = node.textContent ?? '';
  const before = text.slice(0, range.startOffset);
  const braceIdx = before.lastIndexOf('{');

  if (braceIdx === -1) {
    closeAutocomplete();
    return;
  }

  const query = before.slice(braceIdx + 1);
  if (/[\s}]/.test(query)) {
    closeAutocomplete();
    return;
  }

  const rect = range.getBoundingClientRect();
  dropdownPos.value = { left: rect.left, top: rect.bottom + 4 };
  dropdownQuery.value = query;
  activeIndex.value = 0;
  autocompleteStart = { node, offset: braceIdx };
  dropdownOpen.value = true;
}

function selectAutocomplete(variable: TemplateVariable) {
  if (!autocompleteStart) return;
  const { node, offset: braceOffset } = autocompleteStart;
  const editor = editorRef.value;
  if (!editor || !editor.contains(node)) {
    closeAutocomplete();
    return;
  }

  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) {
    closeAutocomplete();
    return;
  }

  const deleteRange = document.createRange();
  deleteRange.setStart(node, braceOffset);
  deleteRange.setEnd(sel.getRangeAt(0).startContainer, sel.getRangeAt(0).startOffset);
  deleteRange.deleteContents();

  const insertRange = document.createRange();
  insertRange.setStart(node, braceOffset);
  insertRange.collapse(true);
  closeAutocomplete();
  insertBadgeAtRange(variable.key, insertRange);
}

function onDropdownItemClick(variable: TemplateVariable) {
  isDropdownClick = false;
  const editor = editorRef.value;
  if (!editor) return;
  editor.focus();
  if (savedRange && editor.contains(savedRange.startContainer)) {
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(savedRange);
  }
  selectAutocomplete(variable);
}

function closeAutocomplete() {
  dropdownOpen.value = false;
  dropdownQuery.value = '';
  activeIndex.value = 0;
  autocompleteStart = null;
  isDropdownClick = false;
}

function handleInput() {
  if (!isInternalUpdate.value) emitFromDOM();
  checkAutocomplete();
}

function saveSelection() {
  const sel = window.getSelection();
  if (sel && sel.rangeCount > 0 && editorRef.value?.contains(sel.anchorNode)) {
    savedRange = sel.getRangeAt(0).cloneRange();
  }
}

function handleBlur() {
  saveSelection();
  if (isDropdownClick) return;
  closeAutocomplete();
}

function handleKeydown(e: KeyboardEvent) {
  if (dropdownOpen.value) {
    const items = filteredVariables.value;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeAutocomplete();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      activeIndex.value = (activeIndex.value + 1) % items.length;
      scrollActiveIntoView();
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      activeIndex.value = (activeIndex.value - 1 + items.length) % items.length;
      scrollActiveIntoView();
      return;
    }
    if ((e.key === 'Enter' || e.key === 'Tab') && items.length > 0) {
      e.preventDefault();
      selectAutocomplete(items[activeIndex.value]!);
      return;
    }
  }
  if (e.key === 'Enter') {
    e.preventDefault();
    return;
  }
  if (e.key === 'Backspace' || e.key === 'Delete') tryDeleteAdjacentBadge(e);
}

function scrollActiveIntoView() {
  nextTick(() => {
    const container = dropdownRef.value?.querySelector('.overflow-y-auto');
    const active = dropdownRef.value?.querySelector('[data-active="true"]') as HTMLElement | null;
    if (!container || !active) return;
    const cRect = container.getBoundingClientRect();
    const aRect = active.getBoundingClientRect();
    if (aRect.top < cRect.top) {
      container.scrollTop += aRect.top - cRect.top;
    } else if (aRect.bottom > cRect.bottom) {
      container.scrollTop += aRect.bottom - cRect.bottom;
    }
  });
}

function handlePaste(e: ClipboardEvent) {
  e.preventDefault();
  const text = e.clipboardData?.getData('text/plain');
  if (!text) return;

  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return;
  const range = sel.getRangeAt(0);
  range.deleteContents();

  const fragment = document.createDocumentFragment();
  let lastNode: Node | null = null;
  for (const seg of parse(text)) {
    lastNode = seg.type === 'text' ? document.createTextNode(seg.value) : createBadge(seg.key);
    fragment.appendChild(lastNode);
  }

  range.insertNode(fragment);
  if (lastNode) {
    range.setStartAfter(lastNode);
    range.setEndAfter(lastNode);
    sel.removeAllRanges();
    sel.addRange(range);
  }
  emitFromDOM();
}

function handleCopy(e: ClipboardEvent) {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return;
  e.preventDefault();
  e.clipboardData?.setData('text/plain', serialize(walkNodes(sel.getRangeAt(0).cloneContents())));
}

function handleChipDragStart(e: DragEvent, variable: TemplateVariable) {
  if (!e.dataTransfer) return;
  dragSourceBadge = null;
  e.dataTransfer.effectAllowed = 'copy';
  e.dataTransfer.setData(MIME_TYPE, variable.key);
  e.dataTransfer.setData('text/plain', `{${variable.key}}`);
}

function handleDragOver(e: DragEvent) {
  if (!e.dataTransfer?.types.includes(MIME_TYPE)) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = dragSourceBadge ? 'move' : 'copy';
  isDragOver.value = true;

  const range = getSafeRange(e);
  const sel = window.getSelection();
  sel?.removeAllRanges();
  sel?.addRange(range);
}

function handleDragLeave(e: DragEvent) {
  if (!editorRef.value?.contains(e.relatedTarget as Node | null)) {
    isDragOver.value = false;
  }
}

function handleDrop(e: DragEvent) {
  isDragOver.value = false;
  if (!e.dataTransfer?.types.includes(MIME_TYPE)) return;
  e.preventDefault();
  e.stopPropagation();

  const key = e.dataTransfer.getData(MIME_TYPE);
  if (!key) return;

  const editor = editorRef.value;
  if (!editor) return;

  if (
    e.dataTransfer.types.includes(MIME_MOVE) &&
    dragSourceBadge &&
    editor.contains(dragSourceBadge)
  ) {
    dragSourceBadge.remove();
  }

  insertBadgeAtRange(key, getSafeRange(e));
  dragSourceBadge = null;
}

function insertVariable(variable: TemplateVariable) {
  const editor = editorRef.value;
  if (!editor || props.disabled) return;
  editor.focus();
  const range = getEditorRange();
  range.deleteContents();
  insertBadgeAtRange(variable.key, range);
}

onMounted(renderEditor);

watch(
  () => props.modelValue,
  (newVal) => {
    if (isInternalUpdate.value) return;
    const editor = editorRef.value;
    if (!editor) return;
    if (serialize(walkNodes(editor)) !== (newVal ?? '')) renderEditor();
  },
);
</script>

<template>
  <Field :data-invalid="!!error || undefined">
    <FieldLabel :for="fieldKey">
      {{ config.label || fieldKey }}
      <span
        v-if="config.required"
        class="text-destructive"
      >*</span>
      <Badge
        v-if="showInheritedBadge"
        variant="outline"
        class="text-xs font-normal"
      >
        {{ t('plugins.config.inheritedFromOrg') }}
      </Badge>
    </FieldLabel>

    <div class="relative">
      <div
        :id="fieldKey"
        ref="editorRef"
        :contenteditable="!disabled"
        role="textbox"
        :aria-invalid="!!error || undefined"
        :data-placeholder="placeholderText"
        class="template-editor border-input dark:bg-input/30 focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 min-h-9 w-full rounded-md border bg-transparent px-3 py-1.5 text-sm leading-7 shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-[3px]"
        :class="{
          'pointer-events-none cursor-not-allowed opacity-50': disabled,
          'border-ring ring-ring/50 ring-[3px]': isDragOver,
        }"
        @input="handleInput"
        @keydown="handleKeydown"
        @paste="handlePaste"
        @copy="handleCopy"
        @blur="handleBlur"
        @keyup="saveSelection"
        @mouseup="saveSelection"
        @dragover="handleDragOver"
        @dragleave="handleDragLeave"
        @drop="handleDrop"
      />
    </div>

    <Teleport to="body">
      <div
        v-if="dropdownOpen && filteredVariables.length > 0"
        ref="dropdownRef"
        :style="{ left: `${dropdownPos.left}px`, top: `${dropdownPos.top}px` }"
        class="bg-popover text-popover-foreground animate-in fade-in-0 zoom-in-95 fixed z-[999] max-w-[320px] min-w-[240px] overflow-hidden rounded-md border shadow-md"
        @pointerdown.stop="isDropdownClick = true"
        @mousedown.stop
      >
        <div class="max-h-[200px] overflow-y-auto p-1">
          <button
            v-for="(v, i) in filteredVariables"
            :key="v.key"
            type="button"
            :data-active="i === activeIndex ? 'true' : undefined"
            class="flex w-full cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm whitespace-nowrap outline-none"
            :class="{ 'bg-accent text-accent-foreground': i === activeIndex }"
            @click="onDropdownItemClick(v)"
            @mouseenter="activeIndex = i"
          >
            {{ v.label }}
            <span class="text-muted-foreground ml-auto font-mono text-xs">{{ v.key }}</span>
          </button>
        </div>
      </div>
    </Teleport>

    <Collapsible
      v-if="variables.length > 0"
      v-model:open="variablesPanelOpen"
      class="mt-1.5"
    >
      <CollapsibleTrigger as-child>
        <Button
          variant="ghost"
          size="sm"
          class="h-7 gap-1 px-2 text-xs"
        >
          <Braces class="size-3" />
          {{ t('plugins.config.fields.template.variables') }}
          <ChevronDown
            class="size-3 transition-transform duration-200"
            :class="{ '-rotate-90': !variablesPanelOpen }"
          />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div class="bg-muted/50 mt-1.5 space-y-2.5 rounded-md border p-2.5">
          <div
            v-for="(vars, groupName) in groupedVariables"
            :key="groupName"
          >
            <p
              class="text-muted-foreground mb-1.5 text-[11px] font-medium tracking-wider uppercase"
            >
              {{ groupName }}
            </p>
            <div class="flex flex-wrap gap-1">
              <button
                v-for="v in vars"
                :key="v.key"
                type="button"
                draggable="true"
                :disabled="disabled"
                class="hover:bg-accent hover:text-accent-foreground bg-background inline-flex cursor-grab items-center gap-1 rounded-md border px-1.5 py-0.5 text-xs font-medium transition-colors active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-50"
                @dragstart="handleChipDragStart($event, v)"
                @click="insertVariable(v)"
              >
                <GripVertical class="size-3 opacity-40" />
                {{ v.label }}
              </button>
            </div>
          </div>
        </div>
      </CollapsibleContent>
    </Collapsible>

    <FieldDescription v-if="config.description">
      {{ config.description }}
    </FieldDescription>
    <FieldError
      v-if="error"
      :errors="[error]"
    />
  </Field>
</template>

<style scoped>
.template-editor:empty::before {
  content: attr(data-placeholder);
  color: hsl(var(--muted-foreground));
  pointer-events: none;
}
</style>
