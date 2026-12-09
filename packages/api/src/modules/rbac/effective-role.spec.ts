import { FormRole } from '../../common/enums/form-role.enum';
import { OrganizationRole } from '../../common/enums/organization-role.enum';
import { resolveEffectiveRole } from './effective-role';

describe('resolveEffectiveRole', () => {
  const base = {
    isGlobalAdmin: false,
    memberRole: null,
    orgRole: null,
    orgVisible: false,
  };

  it('grants owner to global admins regardless of membership', () => {
    expect(resolveEffectiveRole(FormRole, { ...base, isGlobalAdmin: true })).toBe(FormRole.OWNER);
  });

  it('keeps owner for the resource owner even as plain org member', () => {
    expect(
      resolveEffectiveRole(FormRole, {
        ...base,
        memberRole: FormRole.OWNER,
        orgRole: OrganizationRole.MEMBER,
      }),
    ).toBe(FormRole.OWNER);
  });

  it.each([OrganizationRole.OWNER, OrganizationRole.ADMIN])(
    'grants editor to org %s on a private resource without membership',
    (orgRole) => {
      expect(resolveEffectiveRole(FormRole, { ...base, orgRole })).toBe(FormRole.EDITOR);
    },
  );

  it('upgrades an org admin who is only a viewer to editor', () => {
    expect(
      resolveEffectiveRole(FormRole, {
        ...base,
        memberRole: FormRole.VIEWER,
        orgRole: OrganizationRole.ADMIN,
      }),
    ).toBe(FormRole.EDITOR);
  });

  it('keeps owner for an org admin who owns the resource', () => {
    expect(
      resolveEffectiveRole(FormRole, {
        ...base,
        memberRole: FormRole.OWNER,
        orgRole: OrganizationRole.ADMIN,
      }),
    ).toBe(FormRole.OWNER);
  });

  it.each([FormRole.EDITOR, FormRole.VIEWER])('uses the member role %s for org members', (role) => {
    expect(
      resolveEffectiveRole(FormRole, {
        ...base,
        memberRole: role,
        orgRole: OrganizationRole.MEMBER,
        orgVisible: true,
      }),
    ).toBe(role);
  });

  it('grants viewer to org members on org-visible resources', () => {
    expect(
      resolveEffectiveRole(FormRole, {
        ...base,
        orgRole: OrganizationRole.MEMBER,
        orgVisible: true,
      }),
    ).toBe(FormRole.VIEWER);
  });

  it('denies org members on private resources they are not part of', () => {
    expect(
      resolveEffectiveRole(FormRole, {
        ...base,
        orgRole: OrganizationRole.MEMBER,
      }),
    ).toBeNull();
  });

  it('denies non-org-members even on org-visible resources', () => {
    expect(resolveEffectiveRole(FormRole, { ...base, orgVisible: true })).toBeNull();
  });
});
