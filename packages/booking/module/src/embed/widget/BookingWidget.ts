import { fetchWidgetData } from './api';
import { WIDGET_STYLES } from './styles';
import iconClock from './assets/icon-clock.svg?raw';
import iconArrowRight from './assets/icon-arrow-right.svg?raw';
import type { WidgetData, WidgetTheme } from './types';

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  if (remaining === 0) return `${hours}h`;
  return `${hours}h ${remaining}m`;
}

function resolveBookingOrigin(): string {
  const scripts = document.querySelectorAll('script[src*="mpxappointment-booking-widget"]');
  const script = scripts[scripts.length - 1];
  if (script?.getAttribute('src')) {
    try {
      return new URL(script.getAttribute('src')!, window.location.href).origin;
    } catch {
      void 0;
    }
  }
  return window.location.origin;
}

export class BookingWidget extends HTMLElement {
  static observedAttributes = [
    'org',
    'calendar',
    'form',
    'theme',
    'locale',
    'show-slots',
    'preset',
    'button-text',
  ];

  private shadow: ShadowRoot;
  private abortController: AbortController | null = null;

  constructor() {
    super();
    this.shadow = this.attachShadow({ mode: 'open' });
  }

  connectedCallback() {
    this.applyStyles();
    this.renderSkeleton();
    this.loadData();
  }

  disconnectedCallback() {
    this.abortController?.abort();
  }

  attributeChangedCallback() {
    if (this.isConnected) {
      this.abortController?.abort();
      this.renderSkeleton();
      this.loadData();
    }
  }

  private applyStyles() {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(WIDGET_STYLES);
    this.shadow.adoptedStyleSheets = [sheet];

    const theme = this.getTheme();
    if (theme?.darkMode === true) {
      this.setAttribute('data-theme', 'dark');
    } else if (theme?.darkMode === false) {
      this.setAttribute('data-theme', 'light');
    }
  }

  private getTheme(): WidgetTheme | null {
    const raw = this.getAttribute('theme');
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  private async loadData() {
    const org = this.getAttribute('org');
    const calendar = this.getAttribute('calendar');
    const form = this.getAttribute('form');

    if (!org || !calendar || !form) {
      this.renderError('Missing required attributes: org, calendar, form');
      return;
    }

    this.abortController = new AbortController();
    const origin = resolveBookingOrigin();

    try {
      const data = await fetchWidgetData(origin, org, calendar, form, this.abortController.signal);
      this.renderWidget(data);
    } catch (error) {
      if ((error as Error).name === 'AbortError') return;
      const fallbackUrl = `${origin}/${org}/${calendar}/${form}`;
      this.renderError(undefined, fallbackUrl);
    }
  }

  private renderSkeleton() {
    this.shadow.innerHTML = `
      <div class="widget" role="status" aria-label="Loading booking information">
        <div class="skeleton"></div>
      </div>
    `;
  }

  private renderWidget(data: WidgetData) {
    const theme = this.getTheme();
    const preset = this.getAttribute('preset');

    let bookingHref = data.bookingUrl;
    if (preset) {
      bookingHref += `?preset=${encodeURIComponent(preset)}`;
    }

    const avatarHtml = data.calendarAvatarUrl
      ? `<img class="avatar" src="${this.escapeAttr(data.calendarAvatarUrl)}" alt="" loading="lazy" />`
      : `<div class="avatar-placeholder">${this.escapeHtml(data.calendarName.charAt(0).toUpperCase())}</div>`;

    const descriptionHtml = data.calendarDescription
      ? `<p class="description">${this.escapeHtml(data.calendarDescription)}</p>`
      : '';

    const durationsHtml =
      data.allowedDurations.length > 0
        ? `<div class="durations">${data.allowedDurations
            .map((d) => `<span class="duration-chip">${iconClock} ${formatDuration(d)}</span>`)
            .join('')}</div>`
        : '';

    const styleOverrides: string[] = [];
    if (theme?.primaryColor) styleOverrides.push(`--primary: ${theme.primaryColor}`);
    if (theme?.borderRadius) styleOverrides.push(`--radius: ${theme.borderRadius}`);
    if (theme?.fontFamily) styleOverrides.push(`--mpxappointment-font-family: ${theme.fontFamily}`);
    const styleAttr = styleOverrides.length > 0 ? ` style="${styleOverrides.join(';')}"` : '';

    this.shadow.innerHTML = `
      <div class="widget"${styleAttr}>
        <div class="widget-body">
          <div class="header">
            ${avatarHtml}
            <div class="info">
              <h3 class="title">${this.escapeHtml(data.calendarName)}</h3>
              ${descriptionHtml}
            </div>
          </div>
          ${durationsHtml}
          <a class="cta" href="${this.escapeAttr(bookingHref)}" target="_blank" rel="noopener noreferrer">
            ${this.escapeHtml(this.getAttribute('button-text') || 'Book Now')} ${iconArrowRight}
          </a>
        </div>
      </div>
    `;
  }

  private renderError(message?: string, bookingUrl?: string) {
    const fallbackLink = bookingUrl
      ? `<a class="cta" href="${this.escapeAttr(bookingUrl)}" target="_blank" rel="noopener noreferrer">Open Booking Page ${iconArrowRight}</a>`
      : '';

    this.shadow.innerHTML = `
      <div class="widget">
        <div class="error">
          <p class="error-text">${message || 'Unable to load booking information'}</p>
          ${fallbackLink}
        </div>
      </div>
    `;
  }

  private escapeHtml(str: string): string {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  private escapeAttr(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
}
