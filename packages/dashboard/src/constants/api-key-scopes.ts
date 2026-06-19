export interface ApiKeyScopeOption {
  permission: string;
  labelKey: string;
}

export const API_KEY_SCOPE_OPTIONS: ApiKeyScopeOption[] = [
  {
    permission: 'calendar:calendar.read',
    labelKey: 'organizations.settings.apiKeyScopes.readAppointments',
  },
  {
    permission: 'calendar:availability.read',
    labelKey: 'organizations.settings.apiKeyScopes.readAvailability',
  },
  {
    permission: 'organization:calendars.read',
    labelKey: 'organizations.settings.apiKeyScopes.readCalendars',
  },
  {
    permission: 'organization:forms.read',
    labelKey: 'organizations.settings.apiKeyScopes.readForms',
  },
  {
    permission: 'organization:org.read',
    labelKey: 'organizations.settings.apiKeyScopes.readOrganization',
  },
];

export function scopeLabelKey(permission: string): string | null {
  return API_KEY_SCOPE_OPTIONS.find((option) => option.permission === permission)?.labelKey ?? null;
}
