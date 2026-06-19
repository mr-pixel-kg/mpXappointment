import { RbacService } from '../rbac/rbac.service';
import { RoleKey } from '../rbac/rbac.types';

describe('API key creator scope resolution', () => {
  const svc = new RbacService();

  it('calendar:owner includes the curated calendar read scopes', () => {
    const perms = svc.getPermissionsForRole('calendar:owner' as RoleKey);
    expect(perms).toContain('calendar:calendar.read');
    expect(perms).toContain('calendar:availability.read');
  });

  it('calendar:editor includes the curated calendar read scopes', () => {
    const perms = svc.getPermissionsForRole('calendar:editor' as RoleKey);
    expect(perms).toContain('calendar:calendar.read');
    expect(perms).toContain('calendar:availability.read');
  });

  it('organization:owner/admin include the curated org read scopes', () => {
    const owner = svc.getPermissionsForRole('organization:owner' as RoleKey);
    const admin = svc.getPermissionsForRole('organization:admin' as RoleKey);
    expect(owner).toContain('organization:calendars.read');
    expect(owner).toContain('organization:forms.read');
    expect(owner).toContain('organization:org.read');
    expect(admin).toContain('organization:calendars.read');
    expect(admin).toContain('organization:forms.read');
    expect(admin).toContain('organization:org.read');
  });
});
