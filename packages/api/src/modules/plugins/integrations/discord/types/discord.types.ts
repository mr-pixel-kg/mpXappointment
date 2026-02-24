export interface DiscordPluginConfig {
  webhookUrl?: string;
  calendarWebhookUrl?: string;
  notifyOnCreated?: boolean;
  notifyOnConfirmed?: boolean;
  notifyOnCancelled?: boolean;
  notifyOnUpdated?: boolean;
  mentionRole?: string;
  messageTemplate?: string;
  usernameOverride?: string;
  avatarUrlOverride?: string;
}

export interface DiscordEmbedField {
  name: string;
  value: string;
  inline?: boolean;
}

export interface DiscordEmbed {
  title?: string;
  description?: string;
  color?: number;
  fields?: DiscordEmbedField[];
  footer?: { text: string };
  timestamp?: string;
}

export interface DiscordWebhookPayload {
  username?: string;
  avatar_url?: string;
  content?: string;
  embeds: DiscordEmbed[];
}

export const DISCORD_COLORS = {
  CREATED: 5763719,
  CONFIRMED: 3066993,
  CANCELLED: 15548997,
  UPDATED: 3447003,
} as const;
