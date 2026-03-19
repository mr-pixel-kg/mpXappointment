import { MESSAGE_PREFIX, EMBED_EVENT_MAP } from './types';
import type { EmbedEvent, EventCallback } from './types';

export class Messenger {
  private listeners = new Map<EmbedEvent, Set<EventCallback>>();
  private boundHandler: (event: MessageEvent) => void;
  private bookingOrigin: string;
  private iframe: HTMLIFrameElement | null = null;

  constructor(bookingUrl: string) {
    this.bookingOrigin = new URL(bookingUrl).origin;
    this.boundHandler = this.handleMessage.bind(this);
    window.addEventListener('message', this.boundHandler);
  }

  bindIframe(iframe: HTMLIFrameElement) {
    this.iframe = iframe;
  }

  on(event: EmbedEvent, callback: EventCallback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);
  }

  off(event: EmbedEvent, callback: EventCallback) {
    this.listeners.get(event)?.delete(callback);
  }

  sendToIframe(type: string, payload: unknown = {}) {
    this.iframe?.contentWindow?.postMessage(
      { type: `${MESSAGE_PREFIX}${type}`, payload },
      this.bookingOrigin,
    );
  }

  private handleMessage(event: MessageEvent) {
    if (event.origin !== this.bookingOrigin) return;
    if (this.iframe && event.source !== this.iframe.contentWindow) return;
    if (!event.data?.type || typeof event.data.type !== 'string') return;
    if (!event.data.type.startsWith(MESSAGE_PREFIX)) return;

    const embedEvent = EMBED_EVENT_MAP[event.data.type];
    if (!embedEvent) return;

    const callbacks = this.listeners.get(embedEvent);
    if (callbacks) {
      for (const cb of callbacks) {
        try {
          cb(event.data.payload ?? {});
        } catch {
          void 0;
        }
      }
    }
  }

  emit(event: EmbedEvent, payload: Record<string, unknown> = {}) {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      for (const cb of callbacks) {
        try {
          cb(payload);
        } catch {
          void 0;
        }
      }
    }
  }

  destroy() {
    window.removeEventListener('message', this.boundHandler);
    this.listeners.clear();
    this.iframe = null;
  }
}
