import type { PopupConfig, BookingInstance, EmbedEvent, EventCallback } from './types';
import { IframeManager } from './iframe-manager';
import { Messenger } from './messenger';
import { resolveScriptOrigin } from './utils';
import { injectStyles, createSkeleton } from './styles';

export class PopupEmbed implements BookingInstance {
  private iframeManager: IframeManager;
  private messenger: Messenger;
  private overlay: HTMLElement;
  private contentWrapper: HTMLElement;
  private closeButton: HTMLButtonElement;
  private skeleton: HTMLElement | null = null;
  private isOpen = false;
  private destroyed = false;
  private iframeReady = false;
  private previousActiveElement: Element | null = null;
  private savedOverflow = '';
  private boundKeyHandler: (e: KeyboardEvent) => void;
  private boundTriggerHandler: (() => void) | null = null;
  private triggerEl: HTMLElement | null = null;
  private closeTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(config: PopupConfig) {
    injectStyles();

    this.messenger = new Messenger(resolveScriptOrigin());
    this.iframeManager = new IframeManager(config);
    this.messenger.bindIframe(this.iframeManager.iframe);

    this.overlay = document.createElement('div');
    this.overlay.className = 'mpxappointment-overlay';
    this.overlay.setAttribute('role', 'dialog');
    this.overlay.setAttribute('aria-modal', 'true');
    this.overlay.setAttribute('aria-label', 'Book an appointment');

    this.contentWrapper = document.createElement('div');
    this.contentWrapper.className = 'mpxappointment-overlay-content';

    if (config.theme?.borderRadius) {
      this.contentWrapper.style.borderRadius = config.theme.borderRadius;
      this.contentWrapper.style.setProperty('--mpxappointment-radius', config.theme.borderRadius);
    }

    this.closeButton = document.createElement('button');
    this.closeButton.className = 'mpxappointment-overlay-close';
    this.closeButton.setAttribute('aria-label', 'Close booking');
    this.closeButton.textContent = '\u00d7';
    this.closeButton.addEventListener('click', () => this.close());

    this.contentWrapper.appendChild(this.closeButton);
    this.contentWrapper.appendChild(this.iframeManager.iframe);
    this.overlay.appendChild(this.contentWrapper);

    this.overlay.addEventListener('click', (e) => {
      if (e.target === this.overlay) this.close();
    });

    this.boundKeyHandler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && this.isOpen) this.close();
    };

    this.messenger.on('ready', () => {
      this.iframeReady = true;
      this.skeleton?.remove();
      this.skeleton = null;
      this.iframeManager.reveal();
    });

    this.messenger.on('resized', (payload) => {
      const { height } = payload as { height: number };
      if (height > 0) this.iframeManager.updateHeight(height);
    });

    this.messenger.on('closed', () => {
      this.close();
    });

    if (config.trigger) {
      this.triggerEl =
        typeof config.trigger === 'string'
          ? document.querySelector<HTMLElement>(config.trigger)
          : config.trigger;

      if (this.triggerEl) {
        this.boundTriggerHandler = () => this.open();
        this.triggerEl.addEventListener('click', this.boundTriggerHandler);
        this.triggerEl.style.cursor = 'pointer';
      }
    }
  }

  on(event: EmbedEvent, callback: EventCallback): this {
    this.messenger.on(event, callback);
    return this;
  }

  off(event: EmbedEvent, callback: EventCallback): this {
    this.messenger.off(event, callback);
    return this;
  }

  open(): void {
    if (this.isOpen || this.destroyed) return;
    this.isOpen = true;
    this.previousActiveElement = document.activeElement;
    this.savedOverflow = document.body.style.overflow;

    if (this.closeTimer) {
      clearTimeout(this.closeTimer);
      this.closeTimer = null;
    }

    if (!this.iframeReady) {
      this.skeleton?.remove();
      this.skeleton = createSkeleton();
      this.contentWrapper.appendChild(this.skeleton);
    }

    if (!this.overlay.parentNode) {
      document.body.appendChild(this.overlay);
    }

    this.overlay.style.display = '';
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', this.boundKeyHandler);

    requestAnimationFrame(() => {
      this.overlay.classList.add('active');
      this.closeButton.focus();
    });
  }

  close(): void {
    if (!this.isOpen) return;
    this.isOpen = false;

    this.overlay.classList.remove('active');
    document.body.style.overflow = this.savedOverflow;
    document.removeEventListener('keydown', this.boundKeyHandler);

    this.closeTimer = setTimeout(() => {
      this.closeTimer = null;
      this.overlay.style.display = 'none';
      this.skeleton?.remove();
      this.skeleton = null;

      if (this.previousActiveElement instanceof HTMLElement) {
        this.previousActiveElement.focus();
      }
    }, 200);

    this.messenger.emit('closed');
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;

    if (this.closeTimer) {
      clearTimeout(this.closeTimer);
      this.closeTimer = null;
    }

    if (this.triggerEl && this.boundTriggerHandler) {
      this.triggerEl.removeEventListener('click', this.boundTriggerHandler);
    }

    this.isOpen = false;
    document.body.style.overflow = this.savedOverflow;
    document.removeEventListener('keydown', this.boundKeyHandler);
    this.overlay.remove();
    this.skeleton?.remove();
    this.iframeManager.destroy();
    this.messenger.destroy();
  }
}
