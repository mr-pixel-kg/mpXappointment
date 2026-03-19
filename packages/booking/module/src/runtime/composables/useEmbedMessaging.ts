import { onMounted, onUnmounted, onUpdated } from 'vue';

const MESSAGE_PREFIX = 'mpxappointment:';

type MessageType =
  | 'ready'
  | 'resize'
  | 'form-started'
  | 'step-changed'
  | 'date-selected'
  | 'time-selected'
  | 'booked'
  | 'error'
  | 'close-request'
  | 'redirect';

type ParentMessageType = 'init' | 'close' | 'theme-update';

interface ThemePayload {
  primaryColor?: string;
  borderRadius?: string;
  fontFamily?: string;
  darkMode?: boolean | 'auto';
}

function checkEmbedded(): boolean {
  return typeof window !== 'undefined' && window.self !== window.top;
}

function resolveParentOrigin(): string | null {
  if (typeof document === 'undefined') return null;
  try {
    const ref = document.referrer;
    if (ref) return new URL(ref).origin;
  } catch {
    void 0;
  }
  return null;
}

export function useEmbedMessaging() {
  const listeners = new Map<string, Set<(payload: unknown) => void>>();
  let parentOrigin = resolveParentOrigin();
  let resizeObserver: ResizeObserver | null = null;
  let mutationObserver: MutationObserver | null = null;
  let lastReportedHeight = 0;
  let rafId: number | null = null;

  function postToParent(type: MessageType, payload: unknown = {}) {
    if (!checkEmbedded()) return;
    const target = parentOrigin || '*';
    window.parent.postMessage({ type: `${MESSAGE_PREFIX}${type}`, payload }, target);
  }

  function onParentMessage(type: ParentMessageType, callback: (payload: unknown) => void) {
    const fullType = `${MESSAGE_PREFIX}${type}`;
    if (!listeners.has(fullType)) {
      listeners.set(fullType, new Set());
    }
    listeners.get(fullType)!.add(callback);
  }

  function handleMessage(event: MessageEvent) {
    if (!event.data || typeof event.data.type !== 'string') return;
    if (!event.data.type.startsWith(MESSAGE_PREFIX)) return;

    if (!parentOrigin && event.origin) {
      parentOrigin = event.origin;
    }

    const callbacks = listeners.get(event.data.type);
    if (callbacks) {
      for (const cb of callbacks) {
        cb(event.data.payload);
      }
    }
  }

  function reportHeight() {
    const height = document.documentElement.scrollHeight;
    if (height !== lastReportedHeight && height > 0) {
      lastReportedHeight = height;
      postToParent('resize', { height });
    }
  }

  function scheduleHeightUpdate() {
    if (rafId !== null) return;
    rafId = requestAnimationFrame(() => {
      rafId = null;
      reportHeight();
    });
  }

  function observeResize(element: HTMLElement) {
    if (!checkEmbedded()) return;

    resizeObserver = new ResizeObserver(scheduleHeightUpdate);
    resizeObserver.observe(document.body);
    resizeObserver.observe(element);

    mutationObserver = new MutationObserver(scheduleHeightUpdate);
    mutationObserver.observe(element, {
      childList: true,
      subtree: true,
      attributes: true,
      characterData: true,
    });

    reportHeight();
  }

  function applyTheme(theme: ThemePayload | undefined) {
    if (!theme || typeof document === 'undefined') return;

    const root = document.documentElement;
    if (theme.primaryColor) {
      root.style.setProperty('--mpxappointment-primary', theme.primaryColor);
    }
    if (theme.borderRadius) {
      root.style.setProperty('--mpxappointment-radius', theme.borderRadius);
    }
    if (theme.fontFamily) {
      root.style.setProperty('--mpxappointment-font-family', theme.fontFamily);
    }
    if (theme.darkMode === true) {
      root.classList.add('dark');
    } else if (theme.darkMode === false) {
      root.classList.remove('dark');
    }
  }

  if (import.meta.client) {
    onMounted(() => {
      if (checkEmbedded()) {
        window.addEventListener('message', handleMessage);
      }
    });

    onUpdated(scheduleHeightUpdate);

    onUnmounted(() => {
      window.removeEventListener('message', handleMessage);
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
      if (rafId !== null) cancelAnimationFrame(rafId);
      listeners.clear();
    });
  }

  return {
    postToParent,
    onParentMessage,
    observeResize,
    applyTheme,
  };
}
