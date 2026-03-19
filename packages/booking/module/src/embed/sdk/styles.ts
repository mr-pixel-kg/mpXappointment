import embedCss from './assets/embed.css?raw';
import calendarIconSvg from './assets/icon-calendar.svg?raw';

const STYLE_ID = 'mpxappointment-embed-styles';

export function injectStyles() {
  if (document.getElementById(STYLE_ID)) return;

  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = embedCss;
  document.head.appendChild(style);
}

export function createSkeleton(): HTMLElement {
  const skeleton = document.createElement('div');
  skeleton.className = 'mpxappointment-skeleton';
  skeleton.setAttribute('aria-label', 'Loading booking form...');
  skeleton.setAttribute('role', 'status');
  for (let i = 0; i < 4; i++) {
    const line = document.createElement('div');
    line.className = 'mpxappointment-skeleton-line';
    skeleton.appendChild(line);
  }
  return skeleton;
}

export const CALENDAR_ICON_SVG = calendarIconSvg;
