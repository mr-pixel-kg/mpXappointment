import type { SlugRedirectsService } from '../../modules/redirects/slug-redirects.service';

export type MockSlugRedirectsService = jest.Mocked<
  Pick<SlugRedirectsService, 'recordSlugChange' | 'claimSlug' | 'resolveCalendarFormId'>
>;

export function createMockSlugRedirectsService(): MockSlugRedirectsService {
  return {
    recordSlugChange: jest.fn().mockResolvedValue(undefined),
    claimSlug: jest.fn().mockResolvedValue(undefined),
    resolveCalendarFormId: jest.fn().mockResolvedValue(null),
  };
}
