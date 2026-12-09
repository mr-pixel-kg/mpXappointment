import { OrganizationRole } from '../../common/enums/organization-role.enum';

interface ResourceRoleEnum<R extends string> {
  OWNER: R;
  EDITOR: R;
  VIEWER: R;
}

export interface EffectiveRoleInput<R extends string> {
  isGlobalAdmin: boolean;
  memberRole: R | null;
  orgRole: OrganizationRole | null;
  orgVisible: boolean;
}

export interface OrganizationAccess {
  isGlobalAdmin: boolean;
  orgRole: OrganizationRole | null;
}

const ORG_MANAGER_ROLES: ReadonlySet<OrganizationRole> = new Set([
  OrganizationRole.OWNER,
  OrganizationRole.ADMIN,
]);

export function resolveEffectiveRole<R extends string>(
  roles: ResourceRoleEnum<R>,
  { isGlobalAdmin, memberRole, orgRole, orgVisible }: EffectiveRoleInput<R>,
): R | null {
  if (isGlobalAdmin || memberRole === roles.OWNER) {
    return roles.OWNER;
  }

  if (orgRole && ORG_MANAGER_ROLES.has(orgRole)) {
    return roles.EDITOR;
  }

  if (memberRole) {
    return memberRole;
  }

  if (orgVisible && orgRole) {
    return roles.VIEWER;
  }

  return null;
}
