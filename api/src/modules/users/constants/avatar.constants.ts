export const AVATAR_BUCKET = 'avatars';

export const AVATAR_MAX_SIZE = 5 * 1024 * 1024; // 5MB

export const AVATAR_OUTPUT_SIZE = 512; // 512x512px

export const AVATAR_ALLOWED_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;

export type AvatarMimeType = (typeof AVATAR_ALLOWED_MIME_TYPES)[number];
