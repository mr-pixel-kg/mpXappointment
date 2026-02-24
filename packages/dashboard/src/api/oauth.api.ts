import { apiClient } from './index';

export interface OAuthAuthorizationResponse {
  authorizationUrl: string;
  state: string;
}

export const oauthApi = {
  getAuthorizationUrl: async (
    organizationId: string,
    calendarId: string,
    provider: string,
  ): Promise<OAuthAuthorizationResponse> => {
    const { data } = await apiClient.post<OAuthAuthorizationResponse>(
      `/organizations/${organizationId}/calendars/${calendarId}/plugins/${provider}/oauth/authorize`,
    );
    return data;
  },

  disconnect: async (
    organizationId: string,
    calendarId: string,
    provider: string,
  ): Promise<void> => {
    await apiClient.delete(
      `/organizations/${organizationId}/calendars/${calendarId}/plugins/${provider}/oauth/disconnect`,
    );
  },
};
