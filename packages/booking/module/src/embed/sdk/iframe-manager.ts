import type { EmbedConfig, InlineConfig } from './types';
import { resolveScriptOrigin } from './utils';

let counter = 0;

function encodeBase64(obj: unknown): string {
  return btoa(JSON.stringify(obj));
}

export class IframeManager {
  readonly iframe: HTMLIFrameElement;
  readonly id: string;
  private readonly minHeight: string | undefined;

  constructor(config: EmbedConfig | InlineConfig) {
    this.id = `mpxappointment-embed-${++counter}`;
    this.minHeight = 'minHeight' in config ? config.minHeight : undefined;
    this.iframe = document.createElement('iframe');
    this.iframe.id = this.id;
    this.iframe.src = this.buildUrl(config);
    this.iframe.title = 'mpXappointment Booking';
    this.iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups');
    this.iframe.style.cssText =
      'border:none;width:100%;display:block;opacity:0;height:0;overflow:hidden;position:absolute;pointer-events:none;background:transparent;';
    if ('transparent' in config && config.transparent) {
      this.iframe.setAttribute('allowtransparency', 'true');
    }
  }

  reveal() {
    this.iframe.style.opacity = '1';
    this.iframe.style.position = 'static';
    this.iframe.style.pointerEvents = 'auto';
    this.iframe.style.overflow = '';
    if (this.minHeight) {
      this.iframe.style.minHeight = this.minHeight;
    }
  }

  private buildUrl(config: EmbedConfig | InlineConfig): string {
    const base = resolveScriptOrigin();
    const path = `/embed/${config.org}/${config.calendar}/${config.form}`;
    const url = new URL(path, base);

    if (config.preset) url.searchParams.set('preset', config.preset);
    if (config.hideHeader) url.searchParams.set('hideHeader', 'true');
    if ('transparent' in config && config.transparent) url.searchParams.set('transparent', 'true');
    if (config.locale) url.searchParams.set('locale', config.locale);
    if (config.redirectUrl) url.searchParams.set('redirectUrl', config.redirectUrl);
    if (config.theme) url.searchParams.set('theme', encodeBase64(config.theme));
    if (config.prefill) url.searchParams.set('prefill', encodeBase64(config.prefill));
    if (config.utm) url.searchParams.set('utm', encodeBase64(config.utm));

    return url.toString();
  }

  updateHeight(height: number) {
    this.iframe.style.height = `${height}px`;
  }

  mount(container: HTMLElement) {
    container.appendChild(this.iframe);
  }

  destroy() {
    this.iframe.remove();
  }
}
