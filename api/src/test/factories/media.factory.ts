import type { Media } from '../../modules/media/entities/media.entity';

let mediaIdCounter = 0;

export const resetMediaFactory = () => {
  mediaIdCounter = 0;
};

export const createMockMedia = (overrides: Partial<Media> = {}): Media => {
  const id = overrides.id ?? `media-${++mediaIdCounter}`;
  const now = new Date();

  const media = {
    id,
    bucket: overrides.bucket ?? 'avatars',
    key: overrides.key ?? `user-1/${Date.now()}.webp`,
    originalName: overrides.originalName ?? 'avatar.png',
    mimeType: overrides.mimeType ?? 'image/webp',
    size: overrides.size ?? 1024,
    etag: overrides.etag ?? 'test-etag',
    createdAt: overrides.createdAt ?? now,
    updatedAt: overrides.updatedAt ?? now,
    deletedAt: overrides.deletedAt ?? undefined,
    get url() {
      return `http://localhost:3000/storage/${this.bucket}/${this.key}`;
    },
  } as Media;

  return media;
};
