import type { InlineConfig, BookingInstance, EmbedEvent, EventCallback } from './types';
import { IframeManager } from './iframe-manager';
import { Messenger } from './messenger';
import { resolveScriptOrigin } from './utils';
import { injectStyles, createSkeleton } from './styles';

export class InlineEmbed implements BookingInstance {
  private iframeManager: IframeManager;
  private messenger: Messenger;
  private container: HTMLElement;
  private skeleton: HTMLElement | null = null;

  constructor(config: InlineConfig) {
    injectStyles();

    const target =
      typeof config.target === 'string'
        ? document.querySelector<HTMLElement>(config.target)
        : config.target;

    if (!target) {
      throw new Error(`[mpxappointment] Target element not found: ${config.target}`);
    }

    this.container = target;
    const bookingUrl = config.bookingUrl || resolveScriptOrigin();

    this.messenger = new Messenger(bookingUrl);
    this.iframeManager = new IframeManager(config);
    this.messenger.bindIframe(this.iframeManager.iframe);

    this.skeleton = createSkeleton();
    this.container.appendChild(this.skeleton);

    this.messenger.on('ready', () => {
      this.skeleton?.remove();
      this.skeleton = null;
      this.iframeManager.reveal();
    });

    this.messenger.on('resized', (payload) => {
      const { height } = payload as { height: number };
      if (height > 0) {
        this.iframeManager.updateHeight(height);
      }
    });

    this.iframeManager.mount(this.container);
  }

  on(event: EmbedEvent, callback: EventCallback): this {
    this.messenger.on(event, callback);
    return this;
  }

  off(event: EmbedEvent, callback: EventCallback): this {
    this.messenger.off(event, callback);
    return this;
  }

  open(): void {}
  close(): void {}

  destroy(): void {
    this.skeleton?.remove();
    this.iframeManager.destroy();
    this.messenger.destroy();
  }
}
