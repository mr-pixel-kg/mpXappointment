import type { FloatingButtonConfig, BookingInstance, EmbedEvent, EventCallback } from './types';
import { PopupEmbed } from './popup';
import { injectStyles, CALENDAR_ICON_SVG } from './styles';

export class FloatingButtonEmbed implements BookingInstance {
  private popup: PopupEmbed;
  private button: HTMLButtonElement;
  private boundClickHandler: () => void;

  constructor(config: FloatingButtonConfig) {
    injectStyles();

    this.popup = new PopupEmbed(config);

    this.button = document.createElement('button');
    this.button.className = `mpxappointment-fab ${config.buttonPosition ?? 'bottom-right'}`;
    this.button.setAttribute('aria-label', config.buttonText ?? 'Book Appointment');
    this.button.style.backgroundColor = config.buttonColor ?? '#4F46E5';
    this.button.style.color = config.buttonTextColor ?? '#ffffff';

    if (config.buttonIcon !== false) {
      this.button.innerHTML = CALENDAR_ICON_SVG;
    }

    if (config.buttonText) {
      const span = document.createElement('span');
      span.textContent = config.buttonText;
      this.button.appendChild(span);
    }

    this.boundClickHandler = () => this.open();
    this.button.addEventListener('click', this.boundClickHandler);

    document.body.appendChild(this.button);
  }

  on(event: EmbedEvent, callback: EventCallback): this {
    this.popup.on(event, callback);
    return this;
  }

  off(event: EmbedEvent, callback: EventCallback): this {
    this.popup.off(event, callback);
    return this;
  }

  open(): void {
    this.popup.open();
  }

  close(): void {
    this.popup.close();
  }

  destroy(): void {
    this.button.removeEventListener('click', this.boundClickHandler);
    this.button.remove();
    this.popup.destroy();
  }
}
