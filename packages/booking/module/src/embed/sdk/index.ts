import type { InlineConfig, PopupConfig, FloatingButtonConfig, BookingInstance } from './types';
import { InlineEmbed } from './inline';
import { PopupEmbed } from './popup';
import { FloatingButtonEmbed } from './floating-button';

function inline(config: InlineConfig): BookingInstance {
  return new InlineEmbed(config);
}

function popup(config: PopupConfig): BookingInstance {
  return new PopupEmbed(config);
}

function floatingButton(config: FloatingButtonConfig): BookingInstance {
  return new FloatingButtonEmbed(config);
}

export { inline, popup, floatingButton };
export type { InlineConfig, PopupConfig, FloatingButtonConfig, BookingInstance };
