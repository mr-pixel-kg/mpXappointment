<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick } from 'vue';

const isOpen = ref(false);
const contentRef = ref<HTMLElement | null>(null);

let svgDisplayW = 0;
let svgDisplayH = 0;
let currentScale = 1;
let currentX = 0;
let currentY = 0;

const displayTransform = ref('');

const isDragging = ref(false);
let dragStartX = 0;
let dragStartY = 0;
let startTranslateX = 0;
let startTranslateY = 0;

const MIN_SCALE = 0.3;
const MAX_SCALE = 8;
const ZOOM_SENSITIVITY = 0.003;
const ZOOM_STEP = 0.85;

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function applyTransform() {
  displayTransform.value = `translate(${currentX}px, ${currentY}px) scale(${currentScale})`;
}

function centerOnViewport() {
  const scaledW = svgDisplayW * currentScale;
  const scaledH = svgDisplayH * currentScale;
  currentX = (window.innerWidth - scaledW) / 2;
  currentY = (window.innerHeight - scaledH) / 2;
  applyTransform();
}

function getDiagramId(target: HTMLElement): string | null {
  try {
    const svg = target.querySelector('svg');
    if (!svg) return null;

    const titleEl = svg.querySelector('title');
    if (titleEl?.textContent) {
      const slug = slugify(titleEl.textContent);
      if (slug) return `diagram-${slug}`;
    }

    const id = svg.getAttribute('id');
    if (id?.startsWith('mermaid-')) return id;

    const allMermaids = Array.from(document.querySelectorAll('.mermaid'));
    const index = allMermaids.indexOf(target);
    return index >= 0 ? `d${index}` : null;
  } catch {
    return null;
  }
}

function updateHash(diagramId: string) {
  history.replaceState(
    null,
    '',
    `${window.location.pathname}${window.location.search}#${diagramId}`,
  );
}

function clearHash() {
  history.replaceState(null, '', window.location.pathname + window.location.search);
}

function open(target: HTMLElement) {
  const svg = target.querySelector('svg');
  if (!svg) return;

  const diagramId = getDiagramId(target);
  if (diagramId) updateHash(diagramId);

  isOpen.value = true;

  nextTick(() => {
    try {
      if (!contentRef.value) {
        throw new Error('Content container not available');
      }

      const clone = svg.cloneNode(true) as SVGElement;

      let svgW = 0;
      let svgH = 0;
      const viewBox = svg.getAttribute('viewBox');
      if (viewBox) {
        const parts = viewBox.split(/[\s,]+/).map(Number);
        if (parts.length >= 4 && isFinite(parts[2]) && isFinite(parts[3])) {
          svgW = parts[2];
          svgH = parts[3];
        }
      }
      if (!svgW || !svgH) {
        const rect = svg.getBoundingClientRect();
        svgW = rect.width;
        svgH = rect.height;
      }
      if (!svgW || !svgH) {
        throw new Error('Could not determine SVG dimensions');
      }

      const maxW = window.innerWidth * 0.85;
      const maxH = window.innerHeight * 0.85;
      const fitScale = Math.min(maxW / svgW, maxH / svgH, 1);
      svgDisplayW = svgW * fitScale;
      svgDisplayH = svgH * fitScale;

      clone.removeAttribute('style');
      clone.setAttribute('width', String(svgDisplayW));
      clone.setAttribute('height', String(svgDisplayH));

      contentRef.value.innerHTML = '';
      contentRef.value.appendChild(clone);

      currentScale = 1;
      centerOnViewport();

      document.addEventListener('keydown', onKeydown);
    } catch (err) {
      console.warn('[MermaidZoom] Failed to open diagram:', err);
      isOpen.value = false;
      if (contentRef.value) contentRef.value.innerHTML = '';
      clearHash();
    }
  });
}

function close() {
  isOpen.value = false;
  if (contentRef.value) contentRef.value.innerHTML = '';
  document.removeEventListener('keydown', onKeydown);
  clearHash();
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') close();
}

function zoomAtPoint(cursorX: number, cursorY: number, newScale: number) {
  const contentPointX = (cursorX - currentX) / currentScale;
  const contentPointY = (cursorY - currentY) / currentScale;
  currentX = cursorX - contentPointX * newScale;
  currentY = cursorY - contentPointY * newScale;
  currentScale = newScale;
  applyTransform();
}

function onWheel(e: WheelEvent) {
  e.preventDefault();

  let factor: number;
  if (e.ctrlKey) {
    factor = 1 - e.deltaY * ZOOM_SENSITIVITY;
  } else if (Math.abs(e.deltaY) > 50) {
    factor = e.deltaY > 0 ? ZOOM_STEP : 1 / ZOOM_STEP;
  } else {
    factor = 1 - e.deltaY * ZOOM_SENSITIVITY * 3;
  }

  const newScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, currentScale * factor));
  zoomAtPoint(e.clientX, e.clientY, newScale);
}

function onPointerDown(e: PointerEvent) {
  const t = e.target;
  if (t instanceof Element && t.closest('.mermaid-zoom-close')) return;
  if (e.button !== 0) return;
  isDragging.value = true;
  dragStartX = e.clientX;
  dragStartY = e.clientY;
  startTranslateX = currentX;
  startTranslateY = currentY;
  (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
}

function onPointerMove(e: PointerEvent) {
  if (!isDragging.value) return;
  currentX = startTranslateX + (e.clientX - dragStartX);
  currentY = startTranslateY + (e.clientY - dragStartY);
  applyTransform();
}

function onPointerUp() {
  isDragging.value = false;
}

function onClick(e: MouseEvent) {
  if (isOpen.value) return;
  const t = e.target;
  if (!(t instanceof Element)) return;
  const target = t.closest('.mermaid') as HTMLElement | null;
  if (target) open(target);
}

function onDoubleClick(e: MouseEvent) {
  const t = e.target;
  if (t instanceof Element && t.closest('.mermaid-zoom-close')) return;
  currentScale = 1;
  centerOnViewport();
}

let hashObserver: MutationObserver | null = null;
let hashObserverTimer: ReturnType<typeof setTimeout> | null = null;

function parseDiagramHash(): string | null {
  const hash = window.location.hash.slice(1);
  if (!hash) return null;
  if (/^diagram-[\w-]+$/.test(hash)) return hash;
  if (/^mermaid-\d+$/.test(hash)) return hash;
  if (/^d\d+$/.test(hash)) return hash;
  return null;
}

function findTargetForHash(diagramId: string): HTMLElement | null {
  try {
    if (diagramId.startsWith('diagram-')) {
      const slug = diagramId.slice(8);
      const all = document.querySelectorAll('.mermaid');
      for (const el of all) {
        const titleEl = el.querySelector('svg title');
        if (titleEl?.textContent && slugify(titleEl.textContent) === slug) {
          return el as HTMLElement;
        }
      }
      return null;
    }

    if (diagramId.startsWith('mermaid-')) {
      const svg = document.getElementById(diagramId);
      return (svg?.closest('.mermaid') as HTMLElement | null) ?? null;
    }

    const index = parseInt(diagramId.slice(1), 10);
    if (isNaN(index)) return null;
    const el = document.querySelectorAll('.mermaid')[index] as HTMLElement | undefined;
    return el?.querySelector('svg') ? el : null;
  } catch {
    return null;
  }
}

function stopHashObserver() {
  if (hashObserverTimer !== null) {
    clearTimeout(hashObserverTimer);
    hashObserverTimer = null;
  }
  hashObserver?.disconnect();
  hashObserver = null;
}

function tryOpenFromHash() {
  const diagramId = parseDiagramHash();
  if (!diagramId || isOpen.value) return;

  const target = findTargetForHash(diagramId);
  if (target) {
    stopHashObserver();
    open(target);
    return;
  }

  if (hashObserver) return;
  hashObserver = new MutationObserver(() => {
    const t = findTargetForHash(diagramId);
    if (t) {
      stopHashObserver();
      open(t);
    }
  });
  hashObserver.observe(document.body, { childList: true, subtree: true });

  hashObserverTimer = setTimeout(() => stopHashObserver(), 15000);
}

function onHashChange() {
  if (parseDiagramHash()) {
    if (!isOpen.value) tryOpenFromHash();
  } else if (isOpen.value) {
    close();
  }
}

onMounted(() => {
  document.addEventListener('click', onClick);
  window.addEventListener('hashchange', onHashChange);
  tryOpenFromHash();
});

onUnmounted(() => {
  document.removeEventListener('click', onClick);
  document.removeEventListener('keydown', onKeydown);
  window.removeEventListener('hashchange', onHashChange);
  stopHashObserver();
});
</script>

<template>
  <div v-if="isOpen">
    <div
      class="mermaid-zoom-overlay"
      :style="{ cursor: isDragging ? 'grabbing' : 'grab' }"
      @wheel.prevent="onWheel"
      @dblclick="onDoubleClick"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
    >
      <div
        ref="contentRef"
        class="mermaid-zoom-content"
        :style="{ transform: displayTransform }"
      />
    </div>
    <button
      class="mermaid-zoom-close"
      @click="close"
      @pointerdown.stop
    >
      Close
    </button>
  </div>
</template>

<style>
.mermaid-zoom-overlay {
  position: fixed;
  inset: 0;
  z-index: 9998;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);
  touch-action: none;
  overflow: hidden;
}

.mermaid-zoom-content {
  position: absolute;
  top: 0;
  left: 0;
  transform-origin: 0 0;
  user-select: none;
  pointer-events: none;
}

.mermaid-zoom-close {
  position: fixed;
  top: 16px;
  right: 20px;
  z-index: 9999;
  border: 1px solid rgba(255, 255, 255, 0.25);
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  padding: 8px 16px;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  font-family: inherit;
  font-weight: 500;
  line-height: 1;
}

.mermaid-zoom-close:hover {
  background: rgba(0, 0, 0, 0.8);
  border-color: rgba(255, 255, 255, 0.4);
}
</style>
