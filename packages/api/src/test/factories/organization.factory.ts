import type { Organization } from '../../modules/organizations/entities/organization.entity';

let organizationIdCounter = 0;

export const resetOrganizationFactory = () => {
  organizationIdCounter = 0;
};

export const createMockOrganization = (overrides: Partial<Organization> = {}): Organization => {
  const id = overrides.id ?? `org-${++organizationIdCounter}`;
  const now = new Date();

  return {
    id,
    name: overrides.name ?? `Test Organization ${organizationIdCounter}`,
    slug: overrides.slug ?? `test-organization-${organizationIdCounter}`,
    logo: 'logo' in overrides ? overrides.logo : null,
    memberships: overrides.memberships ?? [],
    invitations: overrides.invitations ?? [],
    pluginConfigs: overrides.pluginConfigs ?? [],
    quota: 'quota' in overrides ? overrides.quota : undefined,
    get paid() {
      return !!this.quota;
    },
    createdAt: overrides.createdAt ?? now,
    updatedAt: overrides.updatedAt ?? now,
    deletedAt: 'deletedAt' in overrides ? overrides.deletedAt : undefined,
  } as Organization;
};
